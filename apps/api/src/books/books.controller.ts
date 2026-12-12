import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, ParseUUIDPipe, Post, Put, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { BOOK_SHELVES, PERMISSIONS, createBookSchema, isBookShelf, type CreateBookDto } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { BooksService } from './books.service.js';

@ApiTags('books')
@ApiBearerAuth()
@Controller('books')
@RequirePermissions(PERMISSIONS.LEARN)
export class BooksController {
  constructor(private readonly books: BooksService) {}

  @Get()
  @ApiOperation({ summary: 'Published original/licensed books on one shelf' })
  list(@Query('shelf') shelf: string) {
    if (!isBookShelf(shelf)) throw new BadRequestException({ message: 'Unknown shelf', code: 'book.badShelf' });
    return this.books.list(BOOK_SHELVES[shelf]);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Reader metadata (page count, watermark text)' })
  reader(@CurrentUser() user: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.books.reader(id, user.email);
  }

  @Get(':id/pages/:n')
  @Throttle({ default: { limit: 240, ttl: 60_000 } })
  @ApiOperation({ summary: 'One page image, for the in-app reader only' })
  async page(
    @CurrentUser() user: RequestUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Param('n', ParseIntPipe) n: number,
    @Res() res: Response,
  ) {
    const isAdmin = user.permissions.includes(PERMISSIONS.BOOK_LICENSE_MANAGE);
    const page = await this.books.page(id, n, isAdmin);
    res.set({
      'content-type': page.mime,
      'content-length': String(page.data.length),
      'cache-control': 'private, no-store',
      'content-disposition': 'inline',
      'x-content-type-options': 'nosniff',
    });
    res.end(Buffer.from(page.data));
  }
}

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin/books')
@RequirePermissions(PERMISSIONS.BOOK_LICENSE_MANAGE)
export class AdminBooksController {
  constructor(private readonly books: BooksService) {}

  @Get()
  list() {
    return this.books.adminList();
  }

  @Post()
  @ApiOperation({ summary: 'Create a book record (original or licensed only; rights must be confirmed)' })
  create(@CurrentUser() user: RequestUser, @Body(new ZodValidationPipe(createBookSchema)) dto: CreateBookDto) {
    return this.books.create(user.id, dto);
  }

  @Put(':id/pages/:n')
  @Throttle({ default: { limit: 600, ttl: 60_000 } })
  @ApiOperation({ summary: 'Upload one page image (raw WebP/JPEG/PNG body)' })
  putPage(@Param('id', new ParseUUIDPipe()) id: string, @Param('n', ParseIntPipe) n: number, @Req() req: Request) {
    return this.books.putPage(id, n, req.body);
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@CurrentUser() user: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.books.setStatus(user.id, id, 'PUBLISHED');
  }

  @Post(':id/unpublish')
  @HttpCode(200)
  unpublish(@CurrentUser() user: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.books.setStatus(user.id, id, 'DRAFT');
  }

  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: RequestUser, @Param('id', new ParseUUIDPipe()) id: string) {
    await this.books.remove(user.id, id);
  }
}

import { BadRequestException, Controller, Get, Param, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PERMISSIONS, isBookShelf } from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { CourseBooksService } from './course-books.service.js';

@ApiTags('books')
@ApiBearerAuth()
@Controller('course-books')
@RequirePermissions(PERMISSIONS.LEARN)
export class CourseBooksController {
  constructor(private readonly books: CourseBooksService) {}

  private shelf(v: unknown) {
    if (!isBookShelf(v)) throw new BadRequestException({ message: 'Unknown shelf', code: 'book.shelf' });
    return v;
  }

  @Get()
  @ApiOperation({ summary: "IELTS GO's own course books for a shelf" })
  list(@CurrentUser() u: RequestUser, @Query('shelf') shelf: string) {
    return this.books.list(u, this.shelf(shelf));
  }

  @Get(':course/:shelf')
  @ApiOperation({ summary: 'A course book, generated from the published course' })
  get(@CurrentUser() u: RequestUser, @Param('course') course: string, @Param('shelf') shelf: string) {
    return this.books.get(u, course.slice(0, 120), this.shelf(shelf));
  }
}

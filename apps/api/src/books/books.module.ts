import { Module } from '@nestjs/common';
import { AdminBooksController, BooksController } from './books.controller.js';
import { BooksService } from './books.service.js';

@Module({ controllers: [BooksController, AdminBooksController], providers: [BooksService] })
export class BooksModule {}

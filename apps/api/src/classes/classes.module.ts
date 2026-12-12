import { Module } from '@nestjs/common';
import { ClassesController, MentorController } from './classes.controller.js';
import { ClassesService } from './classes.service.js';

@Module({ controllers: [MentorController, ClassesController], providers: [ClassesService] })
export class ClassesModule {}

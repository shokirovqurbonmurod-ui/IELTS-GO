import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { z } from 'zod';
import {
  PERMISSIONS,
  assignmentSchema,
  attendanceSchema,
  classSchema,
  gradeSchema,
  joinClassSchema,
  submitAnswerSchema,
  type AssignmentDto,
  type AttendanceDto,
  type ClassDto,
  type GradeDto,
  type JoinClassDto,
  type SubmitAnswerDto,
} from '@ea/shared';
import { CurrentUser, RequirePermissions, type RequestUser } from '../common/decorators.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { ClassesService } from './classes.service.js';

const uuid = () => new ParseUUIDPipe();

/** Mentor panel: groups, attendance, homework and grading. Mentors manage only their own groups. */
@ApiTags('mentor')
@ApiBearerAuth()
@Controller('mentor')
export class MentorController {
  constructor(private readonly classes: ClassesService) {}

  @Get('classes')
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  list(@CurrentUser() u: RequestUser) {
    return this.classes.myClasses(u);
  }

  @Post('classes')
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  create(@CurrentUser() u: RequestUser, @Body(new ZodValidationPipe(classSchema)) dto: ClassDto, @Req() req: Request) {
    return this.classes.create(u, dto, req.ip);
  }

  @Get('classes/:id')
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  detail(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string) {
    return this.classes.detail(u, id);
  }

  @Put('classes/:id')
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  update(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Body(new ZodValidationPipe(classSchema)) dto: ClassDto) {
    return this.classes.update(u, id, dto);
  }

  @Post('classes/:id/archive')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  archive(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Body(new ZodValidationPipe(z.object({ archived: z.boolean() }))) dto: { archived: boolean }) {
    return this.classes.setArchived(u, id, dto.archived);
  }

  @Post('classes/:id/code')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  code(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string) {
    return this.classes.regenerateCode(u, id);
  }

  @Delete('classes/:id/members/:userId')
  @HttpCode(204)
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  removeMember(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Param('userId', uuid()) userId: string, @Req() req: Request) {
    return this.classes.removeMember(u, id, userId, req.ip);
  }

  @Get('classes/:id/attendance')
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  sheet(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Query(new ZodValidationPipe(z.object({ date: z.iso.date() }))) q: { date: string }) {
    return this.classes.attendanceSheet(u, id, q.date);
  }

  @Put('classes/:id/attendance')
  @RequirePermissions(PERMISSIONS.CLASS_MANAGE)
  saveAttendance(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Body(new ZodValidationPipe(attendanceSchema)) dto: AttendanceDto) {
    return this.classes.saveAttendance(u, id, dto);
  }

  @Get('lessons')
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_MANAGE)
  lessons() {
    return this.classes.lessonsForPicker();
  }

  @Post('classes/:id/assignments')
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_MANAGE)
  createAssignment(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Body(new ZodValidationPipe(assignmentSchema)) dto: AssignmentDto, @Req() req: Request) {
    return this.classes.createAssignment(u, id, dto, req.ip);
  }

  @Get('assignments/:id')
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_MANAGE)
  assignment(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string) {
    return this.classes.assignment(u, id);
  }

  @Delete('assignments/:id')
  @HttpCode(204)
  @RequirePermissions(PERMISSIONS.ASSIGNMENT_MANAGE)
  deleteAssignment(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Req() req: Request) {
    return this.classes.deleteAssignment(u, id, req.ip);
  }

  @Post('assignments/:id/grade/:userId')
  @HttpCode(200)
  @RequirePermissions(PERMISSIONS.FEEDBACK_REVIEW)
  grade(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Param('userId', uuid()) userId: string, @Body(new ZodValidationPipe(gradeSchema)) dto: GradeDto) {
    return this.classes.grade(u, id, userId, dto);
  }
}

/** Learner side: join a group with a code, see schedule and homework, hand in answers. */
@ApiTags('classes')
@ApiBearerAuth()
@Controller('classes')
@RequirePermissions(PERMISSIONS.LEARN)
export class ClassesController {
  constructor(private readonly classes: ClassesService) {}

  @Get('mine')
  mine(@CurrentUser() u: RequestUser) {
    return this.classes.mine(u);
  }

  @Post('join')
  @HttpCode(200)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  join(@CurrentUser() u: RequestUser, @Body(new ZodValidationPipe(joinClassSchema)) dto: JoinClassDto) {
    return this.classes.join(u, dto.code);
  }

  @Delete(':id/membership')
  @HttpCode(204)
  leave(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string) {
    return this.classes.leave(u, id);
  }

  @Post('assignments/:id/submit')
  @HttpCode(200)
  submit(@CurrentUser() u: RequestUser, @Param('id', uuid()) id: string, @Body(new ZodValidationPipe(submitAnswerSchema)) dto: SubmitAnswerDto) {
    return this.classes.submit(u, id, dto.answer);
  }
}

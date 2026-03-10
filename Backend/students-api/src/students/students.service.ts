import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { CreateStudentDto } from './dto/create-student.dto'
import { UpdateStudentDto } from './dto/update-student.dto'
import { Student } from './student.entity'

@Injectable()
export class StudentsService {
  constructor(
    @InjectRepository(Student)
    private readonly repo: Repository<Student>,
  ) {}

  list(): Promise<Student[]> {
    return this.repo.find({ order: { createdAt: 'DESC' } })
  }

  async get(id: string): Promise<Student> {
    const student = await this.repo.findOne({ where: { id } })
    if (!student) throw new NotFoundException('Student not found')
    return student
  }

  async create(dto: CreateStudentDto): Promise<Student> {
    try {
      const entity = this.repo.create(dto)
      return await this.repo.save(entity)
    } catch (e: any) {
      if (e?.code === '23505') throw new ConflictException('Email already exists')
      throw e
    }
  }

  async update(id: string, dto: UpdateStudentDto): Promise<Student> {
    const student = await this.repo.findOne({ where: { id } })
    if (!student) throw new NotFoundException('Student not found')

    try {
      const merged = this.repo.merge(student, dto)
      return await this.repo.save(merged)
    } catch (e: any) {
      if (e?.code === '23505') throw new ConflictException('Email already exists')
      throw e
    }
  }

  async remove(id: string): Promise<{ deleted: true }> {
    const res = await this.repo.delete({ id })
    if (!res.affected) throw new NotFoundException('Student not found')
    return { deleted: true }
  }
}

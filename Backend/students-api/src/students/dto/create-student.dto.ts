import { Type } from 'class-transformer'
import { IsEmail, IsInt, IsNotEmpty, IsString, Max, Min } from 'class-validator'

export class CreateStudentDto {
  @IsNotEmpty()
  @IsString()
  name!: string

  @IsEmail()
  email!: string

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  age!: number
}

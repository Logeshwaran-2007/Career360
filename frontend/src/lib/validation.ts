import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const studentRegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  studentCode: z.string().trim().optional().default(''),
  departmentId: z.string().uuid('Select a department'),
  courseId: z.string().uuid('Select a course'),
  year: z.coerce.number().int().min(1).max(6).optional().default(1),
  semesterId: z.string().optional().default(''),
  sectionId: z.string().optional().default(''),
});

export const facultyRegisterSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Official email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  facultyCode: z.string().trim().min(3, 'Faculty ID is required'),
  departmentId: z.string().uuid('Select a department'),
  designation: z.string().trim().min(2, 'Designation is required'),
  assignedSubjects: z.string().trim().min(2, 'Enter at least one subject'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type StudentRegisterFormValues = z.infer<typeof studentRegisterSchema>;
export type FacultyRegisterFormValues = z.infer<typeof facultyRegisterSchema>;

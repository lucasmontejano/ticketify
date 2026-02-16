// src/app/api/auth/register/route.ts
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client'; // Import Prisma types

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, cpf, password } = body;

    if (!name || !email || !cpf || !password) {
      return NextResponse.json(
        { error: 'Todos os campos são obrigatórios' },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email },
          { cpf }
        ]
      }
    });

    if (existingUser) {
      return NextResponse.json(
        { error: 'Email ou CPF já cadastrado' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        cpf,
        password: hashedPassword,
        role: 'BUYER',
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      }
    });

    return NextResponse.json(
      { 
        message: 'Conta criada com sucesso',
        user 
      },
      { status: 201 }
    );

  } catch (error: unknown) {
    // 1. Log the full error to your terminal for debugging
    console.error('Registration Error:', error);

    // 2. Handle specific Prisma errors (Constraint violations, connection issues, etc.)
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return NextResponse.json(
        { 
          error: 'Erro de banco de dados', 
          code: error.code, 
          details: error.message 
        },
        { status: 400 }
      );
    }

    // 3. Handle standard JavaScript errors
    if (error instanceof Error) {
      return NextResponse.json(
        { error: 'Erro interno do servidor', details: error.message },
        { status: 500 }
      );
    }

    // 4. Fallback for unknown error types
    return NextResponse.json(
      { error: 'Um erro desconhecido ocorreu' },
      { status: 500 }
    );
  }
}
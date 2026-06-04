export class AppError extends Error {
  public readonly statusCode: number;
  public readonly status: string;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);

    this.statusCode = statusCode;
    // 4xx errors are 'fail', 5xx errors are 'error'
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error';
    
    // Operational errors are known bugs (e.g., user input errors). 
    // Programming errors are unknown bugs (e.g., undefined variables, syntax errors).
    this.isOperational = true;

    // Capture the stack trace, excluding this constructor call from it
    Error.captureStackTrace(this, this.constructor);
  }
}
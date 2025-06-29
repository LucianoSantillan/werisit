// shared/Result.ts

export class Result<T> {
  public readonly success: boolean;
  public readonly error?: string;
  private readonly _value?: T;

  private constructor(success: boolean, value?: T, error?: string) {
    this.success = success;
    this._value = value;
    this.error = error;

    Object.freeze(this);
  }

  public get value(): T {
    if (!this.success) {
      throw new Error("Cannot access the value of a failed result.");
    }
    return this._value as T;
  }

  public static ok<U>(value: U): Result<U> {
    return new Result<U>(true, value);
  }

  public static fail<U = never>(error: string): Result<U> {
    return new Result<U>(false, undefined, error);
  }

  public static combine(results: Result<unknown>[]): Result<void> {
    for (const result of results) {
      if (!result.success) return Result.fail(result.error ?? "Unknown error");
    }
    return Result.ok(undefined);
  }
}

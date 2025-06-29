export interface IUseQueryReturnValue<R, P> {
    isLoading: boolean;
    data: R | undefined;
    error: string | undefined;
    recall: (params?: P | undefined) => Promise<R | null>;
  }
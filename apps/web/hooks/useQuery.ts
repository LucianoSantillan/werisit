import { useCallback, useEffect, useState } from "react";

import { REQUEST_STATUS } from "@/apps/web/constants/requestStatus";
import { IUseQueryReturnValue } from "@/apps/web/interfaces/IUseQueryReturnValue";
import { getErrorMessage } from "@/apps/web/utils/error";

export const useQuery = <R, P>(
  queryFn: (params?: P) => Promise<R>,
  enabled = true
): IUseQueryReturnValue<R, P> => {
  const [status, setStatus] = useState<REQUEST_STATUS>(REQUEST_STATUS.IDLE);
  const [data, setData] = useState<R>();
  const [error, setError] = useState<string>();
  const isLoading = status === REQUEST_STATUS.LOADING;

  const runQuery = useCallback(async (params?: P) => {
    setStatus(REQUEST_STATUS.LOADING);
    try {
      const response = await queryFn(params);
      setData(response);
      setStatus(REQUEST_STATUS.SUCCESS);
      setError(undefined)
      return response;
    } catch (error) {
      setError(getErrorMessage(error));
      setStatus(REQUEST_STATUS.ERROR);
      return null;
    }
  }, [queryFn]);

  useEffect(() => {
    if (enabled) {
      runQuery();
    }
  }, [enabled, runQuery]);

  return {
    isLoading,
    data,
    error,
    recall: runQuery,
  };
};
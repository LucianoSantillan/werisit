// hooks/useParsedSearchParams.ts
import { useSearchParams } from 'next/navigation';

export function useParsedSearchParams() {
  const params = useSearchParams();

  return {
    boxId: params?.get('boxId') ?? undefined,
    page: params?.get('page') ?? '1',
    filterText: params?.get('filterText') ?? undefined,
    rawParams: params,
  };
}

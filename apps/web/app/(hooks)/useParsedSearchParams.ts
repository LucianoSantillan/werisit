// hooks/useParsedSearchParams.ts
import { useSearchParams } from 'next/navigation';

export function useParsedSearchParams() {
  const params = useSearchParams();
  const page = params?.get('page');


  return {
    boxId: params?.get('boxId') ?? undefined,
    page: (page && parseInt(page)) || 1,
    filterText: params?.get('filterText') ?? undefined,
    rawParams: params,
  };
}

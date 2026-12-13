import { useState } from 'react';

export default function usePagination(items, pageSize = 8) {
  // TODO: Move pagination to the API when list endpoints support page/limit.
  const [requestedPage, setRequestedPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(requestedPage, pageCount);
  const setPage = (nextPage) => {
    setRequestedPage((previousPage) => {
      const value = typeof nextPage === 'function' ? nextPage(previousPage) : nextPage;
      return Math.max(1, Math.min(value, pageCount));
    });
  };

  return {
    items: items.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    page: currentPage,
    pageCount,
    total: items.length,
    pageSize,
    onPageChange: setPage,
    reset: () => setPage(1),
  };
}

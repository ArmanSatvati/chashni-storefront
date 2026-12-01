import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function PaginationNav({
  currentPage,
  totalPages,
  buildHref,
}: {
  currentPage: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  const isFirst = currentPage <= 1;
  const isLast = currentPage >= totalPages;

  return (
    <nav className="pagination" aria-label="صفحه‌بندی نتایج">
      {isFirst ? (
        <span className="pagination__link is-disabled" aria-disabled="true"><ChevronRight size={16} />قبلی</span>
      ) : (
        <Link href={buildHref(currentPage - 1)} className="pagination__link"><ChevronRight size={16} />قبلی</Link>
      )}
      <span className="pagination__status">صفحه {currentPage} از {totalPages}</span>
      {isLast ? (
        <span className="pagination__link is-disabled" aria-disabled="true">بعدی<ChevronLeft size={16} /></span>
      ) : (
        <Link href={buildHref(currentPage + 1)} className="pagination__link">بعدی<ChevronLeft size={16} /></Link>
      )}
    </nav>
  );
}

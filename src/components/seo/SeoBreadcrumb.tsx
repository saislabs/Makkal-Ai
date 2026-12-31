import React from "react";
import Link from "next/link";

export function SeoBreadcrumb({
  items,
}: {
  items: Array<{ name: string; href?: string }>;
}) {
  return (
    <div className="bg-slate-100 border-b border-slate-200 py-2.5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          {items.map((item, i) => {
            const isLast = i === items.length - 1;
            return (
              <React.Fragment key={`${item.name}-${i}`}>
                {i > 0 && <span aria-hidden="true">/</span>}
                {item.href && !isLast ? (
                  <Link href={item.href} className="hover:text-[#0066CC] font-medium">
                    {item.name}
                  </Link>
                ) : (
                  <span aria-current={isLast ? "page" : undefined} className="text-slate-900 font-semibold">
                    {item.name}
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

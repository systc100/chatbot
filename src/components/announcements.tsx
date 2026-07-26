"use client";

import { useEffect, useMemo, useState } from "react";

export type AnnouncementItem = {
  id: string;
  title: string;
  content: string;
  displayType: string;
};

export function CustomerAnnouncements({
  items,
}: {
  items: AnnouncementItem[];
}) {
  const banners = useMemo(
    () => items.filter((i) => i.displayType === "banner" || i.displayType === "both"),
    [items]
  );
  const popups = useMemo(
    () => items.filter((i) => i.displayType === "popup" || i.displayType === "both"),
    [items]
  );

  const [popup, setPopup] = useState<AnnouncementItem | null>(null);

  useEffect(() => {
    if (popups.length === 0) return;
    const first = popups[0];
    const key = `announcement_dismissed_${first.id}`;
    if (typeof window !== "undefined" && localStorage.getItem(key) === "1") {
      return;
    }
    setPopup(first);
  }, [popups]);

  function dismissPopup() {
    if (!popup) return;
    localStorage.setItem(`announcement_dismissed_${popup.id}`, "1");
    setPopup(null);
  }

  return (
    <>
      {banners.length > 0 ? (
        <div className="mb-4 space-y-2">
          {banners.map((a) => (
            <div
              key={a.id}
              className="rounded-md border px-4 py-3 text-sm"
              style={{
                background: "#fff8e8",
                borderColor: "#f0d59a",
                color: "var(--ink)",
              }}
            >
              <div className="font-medium">{a.title}</div>
              <div className="mt-1 whitespace-pre-wrap" style={{ color: "var(--muted)" }}>
                {a.content}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {popup ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-5 shadow-lg">
            <h2 className="text-lg font-semibold">{popup.title}</h2>
            <p className="mt-3 whitespace-pre-wrap text-sm" style={{ color: "var(--muted)" }}>
              {popup.content}
            </p>
            <div className="mt-5 flex justify-end">
              <button type="button" className="btn-primary" onClick={dismissPopup}>
                我知道了
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

"use client";

import { useState } from "react";

export type Genre = { id: number; name: string; slug: string };

interface GenresProps {
  genres: Genre[];
  selectedIds: number[];
  onToggle: (id: number) => void;
}

export function Genres({ genres, selectedIds, onToggle }: GenresProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {genres.map((genre) => (
        <button
          key={genre.id}
          type="button"
          onClick={() => onToggle(genre.id)}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-[background-color,border-color,color,transform,opacity] duration-150 select-none active:scale-[0.98] ${
            selectedIds.includes(genre.id)
              ? "bg-accent/15 text-accent border border-accent/30"
              : "border border-line text-muted hover:border-line/60 hover:text-fg"
          }`}
        >
          {genre.name}
        </button>
      ))}
    </div>
  );
}

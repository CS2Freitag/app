import React, { useState, useRef, useEffect } from 'react';
import { Star, ChevronRight, ChevronDown, GripVertical, Check, Layers } from 'lucide-react';
import { MapData, Language } from '../types';
import { resolveAssetPath } from '../utils/assets';
import { reorderFavoriteIds } from '../utils/favoriteReorder';

interface FavoritesSectionProps {
  favoriteMaps: MapData[];
  onSelectMap: (map: MapData) => void;
  onToggleFavorite: (mapId: string, e: React.MouseEvent) => void;
  onReorderFavorites: (newFavoriteIds: string[]) => void;
  lang: Language;
}

export const FavoritesSection: React.FC<FavoritesSectionProps> = ({
  favoriteMaps,
  onSelectMap,
  onToggleFavorite,
  onReorderFavorites,
  lang,
}) => {
  const isDe = lang === 'de';

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [isSortingMode, setIsSortingMode] = useState<boolean>(false);
  const [pressedFavId, setPressedFavId] = useState<string | null>(null);

  const handleFavoriteSelect = (map: MapData) => {
    if (pressedFavId) return;
    setPressedFavId(map.id);
    window.setTimeout(() => {
      onSelectMap(map);
      setPressedFavId(null);
    }, 125);
  };

  // Collapse state persisted in localStorage
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('cs2freitag_fav_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('cs2freitag_fav_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const longPressTimerRef = useRef<number | null>(null);
  const isLongPressRef = useRef<boolean>(false);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const draggedIdRef = useRef<string | null>(null);
  const dragOverIdRef = useRef<string | null>(null);

  const startDragState = (id: string) => {
    draggedIdRef.current = id;
    dragOverIdRef.current = id;
    setDraggedId(id);
    setDragOverId(id);
  };

  const updateDragOverState = (id: string | null) => {
    dragOverIdRef.current = id;
    setDragOverId((prev) => (prev === id ? prev : id));
  };

  const clearDragState = () => {
    draggedIdRef.current = null;
    dragOverIdRef.current = null;
    setDraggedId(null);
    setDragOverId(null);
  };

  useEffect(() => {
    const gridEl = gridRef.current;
    if (!gridEl) return;

    const preventScrollDuringDrag = (e: TouchEvent) => {
      if (draggedIdRef.current && isSortingMode) {
        e.preventDefault();
      }
    };

    gridEl.addEventListener('touchmove', preventScrollDuringDrag, { passive: false });
    return () => {
      gridEl.removeEventListener('touchmove', preventScrollDuringDrag);
    };
  }, [isSortingMode, isCollapsed, favoriteMaps.length]);

  if (favoriteMaps.length === 0) {
    return (
      <section className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
          <h2 className="text-sm font-bold tracking-wider uppercase text-zinc-300 dark:text-zinc-300 light:text-zinc-800">
            {isDe ? 'Favoriten' : 'Favorites'}
          </h2>
        </div>
        <div className="rounded-xl border border-dashed border-zinc-800 p-4 text-center dark:border-zinc-800 light:border-zinc-300">
          <p className="text-xs text-zinc-500 dark:text-zinc-500 light:text-zinc-600">
            {isDe
              ? 'Noch keine Favoriten festgelegt. Klicke auf den Stern (★) an einer Karte, um schnellen Zugriff zu erhalten.'
              : 'No favorites selected yet. Click the star icon (★) on any map card for 1-click tactical access.'}
          </p>
        </div>
      </section>
    );
  }

  // Reorder helper function (shifts target/intermediate cards instead of swapping)
  const reorder = (sourceId: string, targetId: string) => {
    const currentIds = favoriteMaps.map((m) => m.id);
    const newIds = reorderFavoriteIds(currentIds, sourceId, targetId);
    if (newIds !== currentIds) {
      onReorderFavorites(newIds);
    }
  };

  // Long press cancel/clear
  const handlePressCancel = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  // Long press handler start
  const handlePressStart = (
    mapId: string,
    clientX: number,
    clientY: number,
    target?: EventTarget | null
  ) => {
    if (
      target instanceof HTMLElement &&
      target.closest('[data-star-zone="true"], [data-card-action="true"]')
    ) {
      return;
    }
    isLongPressRef.current = false;
    touchStartPosRef.current = { x: clientX, y: clientY };

    handlePressCancel();

    longPressTimerRef.current = window.setTimeout(() => {
      isLongPressRef.current = true;
      setIsSortingMode(true);
      startDragState(mapId);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(40);
      }
    }, 350);
  };

  // HTML5 Drag & Drop handlers (Desktop)
  const handleDragStart = (e: React.DragEvent, mapId: string) => {
    if (
      e.target instanceof HTMLElement &&
      e.target.closest('[data-star-zone="true"], [data-card-action="true"]')
    ) {
      e.preventDefault();
      return;
    }
    handlePressCancel();
    e.dataTransfer.setData('text/plain', mapId);
    e.dataTransfer.effectAllowed = 'move';
    startDragState(mapId);
  };

  const handleDragOver = (e: React.DragEvent, mapId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    updateDragOverState(mapId);
  };

  const handleDrop = (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain') || draggedIdRef.current;
    if (sourceId && sourceId !== targetId) {
      reorder(sourceId, targetId);
    }
    clearDragState();
  };

  const handleDragEnd = () => {
    clearDragState();
  };

  // Touch Drag Handlers (commits reorder on drop so intermediate cards don't swap mid-drag)
  const handleTouchStart = (e: React.TouchEvent, mapId: string) => {
    if (
      e.target instanceof HTMLElement &&
      e.target.closest('[data-star-zone="true"], [data-card-action="true"]')
    ) {
      return;
    }
    const touch = e.touches[0];
    if (!touch) return;

    if (isSortingMode) {
      isLongPressRef.current = true;
      touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
      startDragState(mapId);
      return;
    }

    handlePressStart(mapId, touch.clientX, touch.clientY, e.target);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartPosRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
    const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);

    if (dx > 8 || dy > 8) {
      if (!isLongPressRef.current && !draggedIdRef.current) {
        handlePressCancel();
      }
    }

    if (draggedIdRef.current && isSortingMode) {
      const elem = document.elementFromPoint(touch.clientX, touch.clientY);
      if (elem) {
        const cardElem = elem.closest('[data-favorite-id]') as HTMLElement | null;
        if (cardElem) {
          const targetId = cardElem.getAttribute('data-favorite-id');
          if (targetId) {
            updateDragOverState(targetId);
          }
        }
      }
    }
  };

  const handleTouchEnd = () => {
    handlePressCancel();
    const sourceId = draggedIdRef.current;
    const targetId = dragOverIdRef.current;
    if (sourceId && targetId && sourceId !== targetId && isSortingMode) {
      reorder(sourceId, targetId);
    }
    clearDragState();
    touchStartPosRef.current = null;
    window.setTimeout(() => {
      isLongPressRef.current = false;
    }, 80);
  };

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={toggleCollapse}
          className="flex items-center gap-2 group text-left cursor-pointer focus:outline-hidden"
          title={
            isCollapsed
              ? isDe
                ? 'Favoriten einblenden'
                : 'Expand favorites'
              : isDe
              ? 'Favoriten ausblenden'
              : 'Collapse favorites'
          }
        >
          <div className="p-1 rounded-md bg-zinc-800/80 group-hover:bg-zinc-700 text-amber-400 border border-zinc-700/80 transition-colors">
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-200 ${
                isCollapsed ? '-rotate-90' : 'rotate-0'
              }`}
            />
          </div>
          <Star className="w-4 h-4 text-amber-400 fill-amber-400 shrink-0" />
          <h2 className="text-sm font-bold tracking-wider uppercase text-zinc-200 group-hover:text-white transition-colors dark:text-zinc-200 light:text-zinc-800">
            {isDe ? 'Schnellzugriff Favoriten' : 'Quick Access Favorites'}
          </h2>
        </button>

        <div className="flex items-center gap-2">
          {!isCollapsed && favoriteMaps.length > 1 && (
            <button
              type="button"
              onClick={() => setIsSortingMode((prev) => !prev)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium transition-colors border ${
                isSortingMode
                  ? 'bg-amber-400 text-zinc-950 border-amber-400 font-bold shadow-md'
                  : 'bg-zinc-800/80 text-zinc-300 border-zinc-700/80 hover:bg-zinc-700'
              }`}
              title={
                isDe
                  ? 'Gedrückt halten oder hier klicken zum Sortieren'
                  : 'Hold card or click to sort'
              }
            >
              {isSortingMode ? (
                <>
                  <Check className="w-3.5 h-3.5 text-zinc-950" />
                  <span>{isDe ? 'Fertig' : 'Done'}</span>
                </>
              ) : (
                <>
                  <GripVertical className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden sm:inline">
                    {isDe ? 'Gedrückt halten zum Sortieren' : 'Hold to sort'}
                  </span>
                  <span className="sm:hidden">
                    {isDe ? 'Sortieren' : 'Sort'}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {!isCollapsed && (
        <div
          ref={gridRef}
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 min-[2100px]:grid-cols-6 gap-3"
        >
          {favoriteMaps.map((map, idx) => {
            const isDraggingThis = draggedId === map.id;
            const isDragOverThis = dragOverId === map.id && draggedId !== map.id;
            const isPressed = pressedFavId === map.id;
            const isLastSlot = idx === favoriteMaps.length - 1;

            return (
              <div
                key={map.id}
                data-favorite-id={map.id}
                draggable
                onDragStart={(e) => handleDragStart(e, map.id)}
                onDragOver={(e) => handleDragOver(e, map.id)}
                onDrop={(e) => handleDrop(e, map.id)}
                onDragEnd={handleDragEnd}
                onMouseDown={(e) => {
                  if (!isSortingMode) {
                    handlePressStart(map.id, e.clientX, e.clientY, e.target);
                  }
                }}
                onMouseUp={handlePressCancel}
                onMouseLeave={handlePressCancel}
                onTouchStart={(e) => handleTouchStart(e, map.id)}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={handleTouchEnd}
                onContextMenu={(e) => {
                  if (isSortingMode || draggedId) {
                    e.preventDefault();
                  }
                }}
                className={`map-card relative overflow-hidden rounded-xl border transition-all duration-100 shadow-md text-left select-none ${
                  isSortingMode || draggedId ? 'touch-none' : ''
                } ${
                  isDraggingThis
                    ? 'opacity-40 border-amber-400 scale-95 ring-2 ring-amber-400/50'
                    : isDragOverThis
                    ? 'border-amber-400 bg-amber-400/15 scale-102 ring-2 ring-amber-400 shadow-[0_0_18px_rgba(251,191,36,0.28)]'
                    : isPressed
                    ? 'is-pressing scale-[0.96] brightness-110 border-amber-400 ring-2 ring-amber-400/90 shadow-[0_0_20px_rgba(251,191,36,0.35)]'
                    : isSortingMode
                    ? `border-amber-400/60 bg-zinc-900/90 light:bg-zinc-100 cursor-grab active:cursor-grabbing ${
                        !draggedId ? 'animate-pulse' : ''
                      }`
                    : 'border-zinc-800 light:border-zinc-300 bg-zinc-900/60 light:bg-white has-[.map-card-trigger:hover]:bg-zinc-800/80 light:has-[.map-card-trigger:hover]:bg-zinc-100 has-[.map-card-trigger:hover]:border-amber-400/60'
                }`}
              >
                {isPressed && (
                  <div className="pointer-events-none absolute inset-0 z-20 bg-amber-400/15 ring-2 ring-inset ring-amber-400/60 rounded-xl" />
                )}
                {isDragOverThis && (
                  <div className="pointer-events-none absolute bottom-2 left-2 z-30 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-zinc-950 shadow-md">
                    {isLastSlot
                      ? isDe
                        ? 'Ans Ende'
                        : 'To end'
                      : isDe
                      ? 'Hierhin'
                      : 'Drop here'}
                  </div>
                )}

                {/* Dedicated Favorite Star Zone (structurally separated from map open click) */}
                <div
                  data-star-zone="true"
                  draggable={false}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    handlePressCancel();
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handlePressCancel();
                  }}
                  onTouchStart={(e) => {
                    e.stopPropagation();
                    handlePressCancel();
                  }}
                  onDragStart={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className="absolute top-0 right-0 z-30 p-2"
                >
                  <button
                    type="button"
                    data-card-action="true"
                    draggable={false}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handlePressCancel();
                      onToggleFavorite(map.id, e);
                    }}
                    className="flex items-center justify-center w-9 h-9 rounded-xl border border-amber-400/40 bg-amber-400/15 hover:bg-amber-400/30 hover:border-amber-400 text-amber-400 transition-colors cursor-pointer shadow-xs"
                    title={
                      isDe ? 'Aus Favoriten entfernen' : 'Remove from favorites'
                    }
                    aria-label={isDe ? 'Aus Favoriten entfernen' : 'Remove from favorites'}
                  >
                    <Star className="w-4 h-4 fill-amber-400" />
                  </button>
                </div>

                {/* Clickable Map Selection Area (sibling of Star Zone) */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    if (
                      e.target instanceof HTMLElement &&
                      e.target.closest('[data-star-zone="true"], [data-card-action="true"]')
                    ) {
                      return;
                    }
                    if (isLongPressRef.current) {
                      e.preventDefault();
                      e.stopPropagation();
                      isLongPressRef.current = false;
                      return;
                    }
                    if (!isSortingMode) {
                      handleFavoriteSelect(map);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (!isSortingMode) {
                        handleFavoriteSelect(map);
                      }
                    }
                  }}
                  className="map-card-trigger group p-3 text-left cursor-pointer focus:outline-hidden"
                >
                  {/* Top row: Grip handle when sorting & Map Name (right padding clears Star zone) */}
                  <div className="flex items-start justify-between gap-2 mb-2 pr-11">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isSortingMode && (
                        <GripVertical className="w-4 h-4 text-amber-400 shrink-0 cursor-grab" />
                      )}
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-sm text-zinc-100 light:text-zinc-950 group-hover:text-white transition-colors truncate">
                          {map.name}
                        </h3>
                        <span className="text-[11px] text-zinc-400 light:text-zinc-600">
                          {map.callouts.length} Callouts
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Radar Preview Thumbnail */}
                  <div className="relative aspect-video w-full rounded-lg overflow-hidden bg-zinc-950 light:bg-zinc-200 border border-zinc-800/80 light:border-zinc-300 flex items-center justify-center">
                    <img
                      src={resolveAssetPath(map.image)}
                      alt={`${map.name} Radar`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-90 group-hover:opacity-100 pointer-events-none"
                      loading="lazy"
                      draggable={false}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/icon.svg';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent pointer-events-none" />
                    {map.lowerImage && (
                      <div className="absolute bottom-1.5 left-1.5 flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900/90 light:bg-white text-zinc-300 light:text-zinc-700 border border-zinc-800 light:border-zinc-300 backdrop-blur-xs pointer-events-none">
                        <Layers className="w-3 h-3 text-zinc-400 light:text-zinc-500" />
                        <span>{isDe ? '2 Ebenen' : '2 Levels'}</span>
                      </div>
                    )}
                    {isSortingMode && (
                      <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-zinc-900/90 light:bg-white text-zinc-300 light:text-zinc-700 border border-zinc-800 light:border-zinc-300 pointer-events-none">
                        <span>{isDe ? 'Ziehen' : 'Drag'}</span>
                        <ChevronRight className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

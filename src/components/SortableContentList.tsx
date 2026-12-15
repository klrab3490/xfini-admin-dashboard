'use client';

import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical,
  Trash2,
  Video,
  FileText,
  File,
  Image as ImageIcon,
  Music,
  Link2,
  Edit2,
  Check,
  X,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import type { ContentItem } from '@/services/courseService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';

interface SortableContentListProps {
  items: ContentItem[];
  contentType: 'videos' | 'notes' | 'pdfs' | 'images' | 'audios' | 'links';
  onReorder: (reorderedItems: ContentItem[]) => void;
  onDelete: (id: string) => void;
  onRename?: (id: string, newTitle: string) => Promise<void>;
  onTogglePublish?: (id: string, isPublished: boolean) => void;
  onToggleOneTimeView?: (id: string, isOneTimeView: boolean) => void;
  emptyMessage?: string;
}

const getContentIcon = (type: ContentItem['type']) => {
  switch (type) {
    case 'video':
      return <Video className="h-4 w-4 text-primary" />;
    case 'pdf':
      return <File className="h-4 w-4 text-primary" />;
    case 'image':
      return <ImageIcon className="h-4 w-4 text-primary" />;
    case 'audio':
      return <Music className="h-4 w-4 text-primary" />;
    case 'link':
      return <Link2 className="h-4 w-4 text-primary" />;
    default:
      return <FileText className="h-4 w-4 text-primary" />;
  }
};

interface SortableItemProps {
  item: ContentItem;
  onDelete: (id: string) => void;
  onRename?: (id: string, newTitle: string) => Promise<void>;
  onTogglePublish?: (id: string, isPublished: boolean) => void;
  onToggleOneTimeView?: (id: string, isOneTimeView: boolean) => void;
}

const SortableItem: React.FC<SortableItemProps> = ({
  item,
  onDelete,
  onRename,
  onTogglePublish,
  onToggleOneTimeView,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
  });
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(item.title);
  const [saving, setSaving] = useState(false);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const handleSaveRename = async () => {
    if (!onRename || !titleDraft.trim() || titleDraft.trim() === item.title) {
      setEditing(false);
      setTitleDraft(item.title);
      return;
    }
    try {
      setSaving(true);
      await onRename(item.id, titleDraft.trim());
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button
          type="button"
          className="cursor-grab touch-none text-muted-foreground hover:text-foreground"
          aria-label="Drag to reorder"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <div className="shrink-0">{getContentIcon(item.type)}</div>

        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="flex items-center gap-1.5">
              <Input
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="h-7 text-sm"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleSaveRename();
                  if (e.key === 'Escape') {
                    setEditing(false);
                    setTitleDraft(item.title);
                  }
                }}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                disabled={saving}
                onClick={() => void handleSaveRename()}
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  setEditing(false);
                  setTitleDraft(item.title);
                }}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate font-medium">{item.title}</p>
              {item.isPublished === false && (
                <Badge variant="secondary" className="text-[10px]">
                  Draft
                </Badge>
              )}
              {item.isOneTimeView && (
                <Badge variant="outline" className="text-[10px]">
                  One-Time View
                </Badge>
              )}
            </div>
          )}
          {item.text && (
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{item.text}</p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {onTogglePublish && (
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Switch
              checked={item.isPublished !== false}
              onCheckedChange={(checked) => onTogglePublish(item.id, checked)}
            />
            Published
          </label>
        )}

        {onToggleOneTimeView && (
          <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Switch
              checked={Boolean(item.isOneTimeView)}
              onCheckedChange={(checked) => onToggleOneTimeView(item.id, checked)}
            />
            1x View
          </label>
        )}

        <div className="flex items-center gap-1">
          {onRename && !editing && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setEditing(true)}
            >
              <Edit2 className="h-3.5 w-3.5" />
            </Button>
          )}
          {item.url && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              nativeButton={false}
              render={
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Open resource"
                />
              }
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive"
            onClick={() => onDelete(item.id)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export const SortableContentList: React.FC<SortableContentListProps> = ({
  items,
  onReorder,
  onDelete,
  onRename,
  onTogglePublish,
  onToggleOneTimeView,
  emptyMessage = 'No content items yet.',
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((i) => i.id === active.id);
    const newIndex = items.findIndex((i) => i.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(items, oldIndex, newIndex).map((item, idx) => ({
      ...item,
      order: idx,
    }));
    onReorder(reordered);
  };

  if (items.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</p>;
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <div className="space-y-2">
          {items.map((item) => (
            <SortableItem
              key={item.id}
              item={item}
              onDelete={onDelete}
              onRename={onRename}
              onTogglePublish={onTogglePublish}
              onToggleOneTimeView={onToggleOneTimeView}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};

export default SortableContentList;

'use client';

import { AlertTriangle, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { BUSINESS_MESSAGES } from '../messages';
import type { Business } from '../types';

type DeleteBusinessDialogProps = {
  business: Business | null;
  open: boolean;
  onOpenChangeAction: (open: boolean) => void;
  onConfirmAction: (business: Business) => void;
  isPending?: boolean;
};

export function DeleteBusinessDialog({
  business,
  open,
  onOpenChangeAction,
  onConfirmAction,
  isPending = false,
}: DeleteBusinessDialogProps) {
  if (!business) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChangeAction}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        <DialogHeader className="text-left">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <DialogTitle>Xóa doanh nghiệp?</DialogTitle>
              <DialogDescription className="mt-1">
                Thao tác này sẽ ẩn doanh nghiệp khỏi danh sách quản trị.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <p className="rounded-lg border border-destructive/20 bg-destructive/5 p-3 text-sm leading-relaxed">
          Doanh nghiệp <strong>{business.name}</strong>.{' '}
          {BUSINESS_MESSAGES.deleteWarning}
        </p>
        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isPending}>
              Hủy bỏ
            </Button>
          </DialogClose>
          <Button
            type="button"
            variant="destructive"
            disabled={isPending}
            onClick={() => onConfirmAction(business)}
            className="gap-2"
          >
            {isPending ? (
              <span className="size-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
            ) : (
              <Trash2 className="size-4" />
            )}
            {isPending ? 'Đang xóa...' : 'Xóa doanh nghiệp'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

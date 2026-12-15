import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ClearResponseDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClear: () => void;
  /** Called when the dialog is gone; preventing it keeps focus from returning to the button. */
  onCloseAutoFocus: (event: Event) => void;
}

export function ClearResponseDialog({
  open,
  onOpenChange,
  onClear,
  onCloseAutoFocus,
}: ClearResponseDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>Clear the response?</AlertDialogTitle>
          <AlertDialogDescription>
            It isn&apos;t kept anywhere, so you&apos;ll have to send the request
            again to see it.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={onClear}>Clear</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

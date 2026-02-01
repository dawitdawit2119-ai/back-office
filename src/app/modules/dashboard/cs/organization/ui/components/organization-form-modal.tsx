import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
  } from "@/components/ui/dialog";
  import { Button } from "@/components/ui/button";
  import { Input } from "@/components/ui/input";
  
  export function OrganizationFormModal({ open, onClose }: any) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Organization</DialogTitle>
          </DialogHeader>
  
          <div className="space-y-4">
            <Input placeholder="Organization name" />
            <Input placeholder="Email" />
            <Input placeholder="Phone" />
  
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button>Create</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }
  
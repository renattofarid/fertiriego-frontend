import { Button } from "@/components/app/button";
import { Plus } from "lucide-react";

interface Props {
  onCreatePurchaseOrder: () => void;
}

export default function PurchaseOrderActions({ onCreatePurchaseOrder }: Props) {
  return (
    <div className="flex gap-2">
      <Button  onClick={onCreatePurchaseOrder}>
        <Plus className="mr-2 h-4 w-4" />
        Crear Orden de Compra
      </Button>
    </div>
  );
}

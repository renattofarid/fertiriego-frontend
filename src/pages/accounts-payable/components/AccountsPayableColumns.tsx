import { parseLocalDate } from "@/lib/utils";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/app/badge";
import { Calendar, Wallet, Eye } from "lucide-react";
import type { PurchaseInstallmentResource } from "../lib/accounts-payable.interface";
import { parse } from "date-fns";
import formatCurrency from "@/lib/formatCurrency";
import { matchCurrency } from "@/lib/core.function";
import { ColumnActions } from "@/components/SelectActions";
import { ButtonAction } from "@/components/ButtonAction";

export const formatDate = (dateString?: string | null) => {
  if (!dateString) return "N/A";
  const date = parseLocalDate(dateString);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

export const getStatusBadge = (installment: PurchaseInstallmentResource) => {
  const pendingAmount = parseFloat(installment.pending_amount);

  if (pendingAmount === 0 || installment.status === "PAGADO") {
    return <Badge variant="default">PAGADO</Badge>;
  }

  if (installment.status === "VENCIDO") {
    return <Badge variant="destructive">VENCIDO</Badge>;
  }

  return <Badge variant="secondary">PENDIENTE</Badge>;
};

export const getAccountsPayableColumns = (
  onOpenPayment: (installment: PurchaseInstallmentResource) => void,
  onOpenQuickView: (installment: PurchaseInstallmentResource) => void,
): ColumnDef<PurchaseInstallmentResource>[] => [
  {
    accessorKey: "purchase_correlativo",
    header: "Compra",
    cell: ({ row }) => (
      <Badge variant={"outline"} className="font-mono font-semibold">
        {row.original.purchase_correlativo}
      </Badge>
    ),
  },
  {
    id: "supplier",
    header: "Proveedor",
    cell: ({ row }) => (
      <span className="text-sm">{row.original.purchase?.supplier_name ?? "-"}</span>
    ),
  },
  {
    id: "document",
    header: "Factura",
    cell: ({ row }) => {
      const purchase = row.original.purchase;
      if (!purchase?.document_number) return <span>-</span>;
      return (
        <div className="flex flex-col">
          <span className="font-mono text-sm">{purchase.document_number}</span>
          <span className="text-xs text-muted-foreground">
            {purchase.document_type}
          </span>
        </div>
      );
    },
  },
  {
    accessorKey: "correlativo",
    header: "Cuota",
    cell: ({ row }) => (
      <Badge variant="outline" className="font-mono">
        {row.original.correlativo}
      </Badge>
    ),
  },
  {
    accessorKey: "installment_number",
    header: "Nº Cuota",
    cell: ({ row }) => (
      <Badge variant="outline">Cuota {row.original.installment_number}</Badge>
    ),
  },
  {
    accessorKey: "letter_number",
    header: "N° Letra",
    cell: ({ row }) =>
      row.original.letter_number ? (
        <Badge variant="secondary" className="font-mono">
          {row.original.letter_number}
        </Badge>
      ) : (
        <span className="text-muted-foreground">-</span>
      ),
  },
  {
    accessorKey: "due_date",
    header: "Fecha Vencimiento",
    cell: ({ row }) => (
      <div className="flex items-center gap-1.5">
        <Calendar className="h-3 w-3 text-muted-foreground" />
        <div className="flex flex-col">
          <span className="text-sm">{formatDate(row.original.due_date)}</span>
          <span className="text-xs text-muted-foreground">
            {(() => {
              if (row.original.status === "PAGADO") {
                return "Pagado";
              }
              if (!row.original.due_date) return "Sin fecha";

              const dueDateParsed = parse(
                row.original.due_date,
                "yyyy-MM-dd",
                new Date(),
              );
              if (isNaN(dueDateParsed.getTime())) return "Sin fecha";

              const daysUntilDue = Math.ceil(
                (dueDateParsed.getTime() -
                  new Date().getTime()) /
                  (1000 * 60 * 60 * 24),
              );

              if (daysUntilDue > 0) {
                return `${daysUntilDue} días para vencer`;
              } else if (daysUntilDue === 0) {
                return "Vence hoy";
              } else {
                return `${Math.abs(daysUntilDue)} días vencido`;
              }
            })()}
          </span>
        </div>
      </div>
    ),
  },
  {
    accessorKey: "amount",
    header: "Monto",
    cell: ({ row }) => (
      <div className="text-right font-semibold">
        {formatCurrency(Number(row.original.amount), {
          currencySymbol: matchCurrency(row.original.currency || "PEN"),
        })}
      </div>
    ),
  },
  {
    accessorKey: "pending_amount",
    header: "Pendiente",
    cell: ({ row }) => {
      const pending = Number(row.original.pending_amount);
      const isPending = pending > 0;
      return (
        <div
          className={`text-right font-semibold ${
            isPending ? "text-destructive" : "text-primary"
          }`}
        >
          {formatCurrency(pending, {
            currencySymbol: matchCurrency(row.original.currency || "PEN"),
          })}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Estado",
    cell: ({ row }) => getStatusBadge(row.original),
  },
  {
    id: "actions",
    header: () => <div className="text-center">Acciones</div>,
    cell: ({ row }) => {
      const isPending = parseFloat(row.original.pending_amount) > 0;
      return (
        <ColumnActions>
          <ButtonAction
            icon={Eye}
            tooltip="Ver detalles de la cuota"
            onClick={() => onOpenQuickView(row.original)}
          />

          <ButtonAction
            icon={Wallet}
            tooltip="Gestionar pagos"
            onClick={() => onOpenPayment(row.original)}
            disabled={!isPending}
            variant="default"
            color="primary"
          />
        </ColumnActions>
      );
    },
  },
];

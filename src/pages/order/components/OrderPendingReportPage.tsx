import { parseLocalDate } from "@/lib/utils";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { startOfMonth, format } from "date-fns";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Archive,
  ClipboardList,
  Eye,
  ListChecks,
  PackageCheck,
  PackageSearch,
} from "lucide-react";
import PageWrapper from "@/components/PageWrapper";
import TitleFormComponent from "@/components/TitleFormComponent";
import { Button } from "@/components/app/button";
import { Badge } from "@/components/app/badge";
import { Progress } from "@/components/ui/progress";
import { DataTable } from "@/components/DataTable";
import DataTablePagination from "@/components/DataTablePagination";
import { ButtonAction } from "@/components/ButtonAction";
import { DateRangePickerFilter } from "@/components/DateRangePickerFilter";
import { SummaryCard } from "@/components/SummaryCard";
import { useBajaOrder, useOrderPendingReport } from "../lib/order.hook";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { errorToast, successToast } from "@/lib/core.function";
import { OrderRoute, OrderDetailRoute } from "../lib/order.interface";
import type { OrderPendingReportEntry } from "../lib/order.interface";
import { SearchableSelectAsync } from "@/components/SearchableSelectAsync";
import { useClients } from "@/pages/client/lib/client.hook";
import type { Option } from "@/lib/core.interface";
import FilterWrapper from "@/components/FilterWrapper";
import ExportButtons from "@/components/ExportButtons";

const mapCustomerOption = (p: any): Option => ({
  value: String(p.id),
  label:
    p.business_name ||
    `${p.names ?? ""} ${p.father_surname ?? ""} ${p.mother_surname ?? ""}`.trim(),
  description: p.number_document || "",
});

export default function OrderPendingReportPage() {
  const navigate = useNavigate();
  const [dateFrom, setDateFrom] = useState<Date | undefined>(
    startOfMonth(new Date()),
  );
  const [dateTo, setDateTo] = useState<Date | undefined>(new Date());
  const [customerId, setCustomerId] = useState("");
  const [page, setPage] = useState(1);
  const [per_page, setPerPage] = useState(10);

  const { mutate: darDeBaja } = useBajaOrder();

  const handleBaja = (id: number) => {
    darDeBaja(id, {
      onSuccess: (res) =>
        successToast(res?.message ?? "Pedido dado de baja correctamente"),
      onError: (error: any) =>
        errorToast(
          error?.response?.data?.message ?? "Error al dar de baja el pedido",
        ),
    });
  };

  const { data, meta, isLoading } = useOrderPendingReport({
    from: dateFrom ? format(dateFrom, "yyyy-MM-dd") : "",
    to: dateTo ? format(dateTo, "yyyy-MM-dd") : "",
    customer_id: customerId || undefined,
    page,
    per_page,
  });

  const excelParams = new URLSearchParams();
  if (customerId) excelParams.append("customer_id", customerId);
  if (dateFrom) excelParams.append("from", format(dateFrom, "yyyy-MM-dd"));
  if (dateTo) excelParams.append("to", format(dateTo, "yyyy-MM-dd"));
  const excelQuery = excelParams.toString();
  const excelEndpoint = `/orders/pending-details/export${
    excelQuery ? `?${excelQuery}` : ""
  }`;

  // Una fila por pedido; sus productos pendientes se muestran agrupados dentro.
  const orders = useMemo(() => data ?? [], [data]);
  const pageProducts = useMemo(
    () => orders.reduce((acc, o) => acc + o.pending_details.length, 0),
    [orders],
  );
  const pagePending = useMemo(
    () =>
      orders.reduce((acc, o) => acc + o.shipping_progress.pending_quantity, 0),
    [orders],
  );

  const columns = useMemo<ColumnDef<OrderPendingReportEntry>[]>(
    () => [
      {
        id: "order",
        header: "Pedido",
        cell: ({ row }) => {
          const { order } = row.original;
          return (
            <div className="flex flex-col gap-1">
              <span className="font-mono font-bold">{order.order_number}</span>
              <span className="text-xs text-muted-foreground">
                {order.order_date &&
                !isNaN(parseLocalDate(order.order_date).getTime())
                  ? format(parseLocalDate(order.order_date), "dd/MM/yyyy")
                  : "-"}
              </span>
              <Badge variant="secondary" className="w-fit">
                {order.status}
              </Badge>
              {order.observations && (
                <span className="max-w-[220px] text-xs font-medium text-blue-600">
                  {order.observations}
                </span>
              )}
            </div>
          );
        },
      },
      {
        id: "customer",
        header: "Cliente",
        cell: ({ row }) => {
          const { customer, warehouse } = row.original.order;
          return (
            <div className="flex flex-col">
              <span className="font-medium">{customer.name}</span>
              <span className="text-xs text-muted-foreground">
                {customer.document_number}
              </span>
              <span className="text-xs text-muted-foreground">
                Almacén: {warehouse.name}
              </span>
            </div>
          );
        },
      },
      {
        id: "pending_details",
        header: "Productos pendientes",
        cell: ({ row }) => (
          <div className="min-w-[320px] overflow-hidden rounded-md border">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-2 py-1 text-left font-medium">Producto</th>
                  <th className="px-2 py-1 text-right font-medium">Total</th>
                  <th className="px-2 py-1 text-right font-medium">
                    Entregado
                  </th>
                  <th className="px-2 py-1 text-right font-medium">
                    Pendiente
                  </th>
                </tr>
              </thead>
              <tbody>
                {row.original.pending_details.map((detail) => (
                  <tr key={detail.id} className="border-t">
                    <td className="px-2 py-1">{detail.product_name}</td>
                    <td className="px-2 py-1 text-right">
                      {detail.quantity_total}
                    </td>
                    <td className="px-2 py-1 text-right">
                      {detail.quantity_shipped}
                    </td>
                    <td className="px-2 py-1 text-right font-semibold text-amber-600">
                      {detail.quantity_pending}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ),
      },
      {
        id: "progress",
        header: "Avance",
        cell: ({ row }) => {
          const progress = row.original.shipping_progress;
          return (
            <div className="flex min-w-[140px] flex-col gap-1">
              <Progress value={progress.progress_percentage} />
              <span className="text-xs text-muted-foreground">
                {progress.shipped_quantity} / {progress.total_quantity}{" "}
                entregado ({progress.progress_percentage}%)
              </span>
              <span className="text-xs font-semibold text-amber-600">
                {progress.pending_quantity} pendiente
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: "Acciones",
        cell: ({ row }) => {
          const { order } = row.original;
          return (
            <div className="flex items-center gap-2">
              <ButtonAction
                icon={Eye}
                tooltip="Ver pedido"
                onClick={() =>
                  navigate(OrderDetailRoute.replace(":id", order.id.toString()))
                }
              />
              <ConfirmationDialog
                trigger={
                  <ButtonAction
                    color="red"
                    icon={Archive}
                    tooltip="Dar de baja"
                  />
                }
                title="Dar de baja pedido"
                description={`¿Está seguro de dar de baja el pedido ${order.order_number}? Sus productos pendientes dejarán de figurar como entregas pendientes.`}
                confirmText="Dar de baja"
                cancelText="Cancelar"
                icon="danger"
                onConfirm={() => handleBaja(order.id)}
              />
            </div>
          );
        },
      },
    ],
    [navigate],
  );

  return (
    <PageWrapper>
      <TitleFormComponent title="Entregas Pendientes" icon="ListChecks">
        <div className="ml-auto flex items-center gap-2">
          <ExportButtons
            excelEndpoint={excelEndpoint}
            excelFileName="entregas-pendientes.xlsx"
            variant="grouped"
          />
          <Button variant="outline" onClick={() => navigate(OrderRoute)}>
            Ir a Pedidos
          </Button>
        </div>
      </TitleFormComponent>

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        <SummaryCard
          icon={<ClipboardList className="size-4" />}
          label="Pedidos con Pendientes"
          value={String(meta?.total ?? 0)}
          color="blue"
        />
        <SummaryCard
          icon={<PackageSearch className="size-4" />}
          label="Productos Pendientes (página)"
          value={String(pageProducts)}
          color="amber"
        />
        <SummaryCard
          icon={<PackageCheck className="size-4" />}
          label="Cantidad Pendiente (página)"
          value={String(pagePending)}
          color="orange"
        />
      </div>

      <DataTable columns={columns} data={orders} isLoading={isLoading}>
        <FilterWrapper>
          <SearchableSelectAsync
            value={customerId}
            onChange={(value) => {
              setCustomerId(value);
              setPage(1);
            }}
            placeholder="Cliente"
            useQueryHook={useClients}
            mapOptionFn={mapCustomerOption}
            className="w-72"
          />
          <DateRangePickerFilter
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateChange={(from, to) => {
              setDateFrom(from);
              setDateTo(to);
              setPage(1);
            }}
            className="w-64"
          />
        </FilterWrapper>
      </DataTable>

      {!isLoading && orders.length === 0 && (
        <div className="mt-2 rounded-lg border border-dashed p-10 text-center text-muted-foreground">
          <ListChecks className="mx-auto mb-3 h-8 w-8 opacity-50" />
          No hay pedidos con entregas pendientes en el rango seleccionado.
        </div>
      )}

      <DataTablePagination
        page={page}
        totalPages={meta?.last_page || 1}
        onPageChange={setPage}
        per_page={per_page}
        setPerPage={(value) => {
          setPerPage(value);
          setPage(1);
        }}
        totalData={meta?.total || 0}
      />
    </PageWrapper>
  );
}

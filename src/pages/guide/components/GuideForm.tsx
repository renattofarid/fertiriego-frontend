"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useEffect, useRef } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/app/button";
import { Badge } from "@/components/app/badge";
import { Loader, Plus, Trash2, Pencil, Truck, ChevronDown, ChevronUp } from "lucide-react";
import { FormSelect } from "@/components/FormSelect";
import { DatePickerFormField } from "@/components/DatePickerFormField";
import { GroupFormSection } from "@/components/GroupFormSection";
import { guideSchema, type GuideSchema } from "../lib/guide.schema";
import { type GuideMotiveResource, MODALITIES } from "../lib/guide.interface";
import type { WarehouseResource } from "@/pages/warehouse/lib/warehouse.interface";
import type { SaleResource } from "@/pages/sale/lib/sale.interface";
import type { PurchaseResource } from "@/pages/purchase/lib/purchase.interface";
import type { WarehouseDocumentResource } from "@/pages/warehouse-document/lib/warehouse-document.interface";
import type { OrderResource } from "@/pages/order/lib/order.interface";
import { format } from "date-fns";
import { isAxiosError } from "axios";
import { SearchableSelect } from "@/components/SearchableSelect";
import { DataTable } from "@/components/DataTable";
import { getPendingOrderDetails } from "@/pages/order/lib/order.actions";
import { errorToast } from "@/lib/core.function";
import { SearchableSelectAsync } from "@/components/SearchableSelectAsync";
import { useProduct } from "@/pages/product/lib/product.hook";
import { FormSelectAsync } from "@/components/FormSelectAsync";
import { useClients } from "@/pages/client/lib/client.hook";
import { useCarriers } from "@/pages/carrier/lib/carrier.hook";
import { useDrivers } from "@/pages/driver/lib/driver.hook";
import { useVehicles } from "@/pages/vehicle/lib/vehicle.hook";
import { useSuppliers } from "@/pages/supplier/lib/supplier.hook";
import { usePurchases } from "@/pages/purchase/lib/purchase.hook";
import { useOrder } from "@/pages/order/lib/order.hook";
import { useSale } from "@/pages/sale/lib/sale.hook";
import type { GetSalesParams } from "@/pages/sale/lib/sale.actions";
import { useWarehouseDocuments } from "@/pages/warehouse-document/lib/warehouse-document.hook";
import { findSaleById } from "@/pages/sale/lib/sale.actions";
import { findPurchaseById } from "@/pages/purchase/lib/purchase.actions";
import { findWarehouseDocumentById } from "@/pages/warehouse-document/lib/warehouse-document.actions";
import { findPersonById } from "@/pages/person/lib/person.actions";
import { getVehicleById } from "@/pages/vehicle/lib/vehicle.actions";
import { AddressPickerField } from "./AddressPickerField";
import { FormInput } from "@/components/FormInput";
import DriverCreateModal from "@/pages/driver/components/DriverCreateModal";
import VehicleModal from "@/pages/vehicle/components/VehicleModal";
import { VEHICLE } from "@/pages/vehicle/lib/vehicle.interface";
import CarrierCreateModal from "@/pages/carrier/components/CarrierCreateModal";
import { Separator } from "@/components/ui/separator";
import { SupplierCreateModal } from "@/pages/supplier/components/SupplierCreateModal";
import { ClientCreateModal } from "@/pages/client/components/ClientCreateModal";

interface GuideFormProps {
  defaultValues: Partial<GuideSchema>;
  onSubmit: (data: any) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  mode?: "create" | "edit";
  warehouses: WarehouseResource[];
  motives: GuideMotiveResource[];
}

interface DetailRow {
  index: string;
  product_id: number;
  product_name?: string;
  description: string;
  quantity: string;
  unit_measure: string;
  weight: string;
}

const createDetailColumns = (
  onEdit: (index: number) => void,
  onDelete: (index: number) => void,
): ColumnDef<DetailRow>[] => [
  {
    accessorKey: "product_id",
    header: "Producto",
    cell: ({ row }) => (
      <span className="text-sm">
        {row.original.product_name || row.original.description || "N/A"}
      </span>
    ),
  },
  {
    accessorKey: "quantity",
    header: "Cantidad",
    cell: ({ getValue }) => (
      <span className="text-sm text-center block">{getValue() as string}</span>
    ),
  },
  {
    accessorKey: "unit_measure",
    header: "Unidad",
    cell: ({ getValue }) => (
      <span className="text-sm text-center block">{getValue() as string}</span>
    ),
  },
  {
    accessorKey: "weight",
    header: "Peso",
    cell: ({ getValue }) => (
      <span className="text-sm text-center block">{getValue() as string}</span>
    ),
  },
  {
    id: "actions",
    header: "Acciones",
    cell: ({ row, table }) => {
      const index = table.getRowModel().rows.findIndex((r) => r.id === row.id);
      return (
        <div className="flex justify-center gap-2">
          <Button type="button" variant="outline" onClick={() => onEdit(index)}>
            <Pencil className="h-3 w-3" />
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => onDelete(index)}
          >
            <Trash2 className="h-3 w-3 text-red-500" />
          </Button>
        </div>
      );
    },
  },
];

const UNIT_MEASUREMENTS = [
  { value: "KGM", label: "Kilogramos (KGM)" },
  { value: "TNE", label: "Toneladas (TNE)" },
  { value: "GRM", label: "Gramos (GRM)" },
  { value: "UND", label: "Unidades (UND)" },
];

const useSalesByNumber = (params: GetSalesParams = {}) => {
  const { search, ...rest } = params;
  const numberSearch = search?.trim();

  return useSale({
    ...rest,
    ...(numberSearch ? { numero: numberSearch } : {}),
  });
};

export const GuideForm = ({
  onCancel,
  defaultValues,
  onSubmit,
  isSubmitting = false,
  mode = "create",
  warehouses,
  motives,
}: GuideFormProps) => {
  const initialOrderId = useRef(defaultValues.order_id || null);
  const initialSaleId = useRef(defaultValues.sale_id || null);
  const initialPurchaseId = useRef(defaultValues.purchase_id || null);
  const initialWarehouseDocumentId = useRef(defaultValues.warehouse_document_id || null);
  const [details, setDetails] = useState<DetailRow[]>([]);
  const [editingDetailIndex, setEditingDetailIndex] = useState<number | null>(
    null,
  );
  const [driverModalOpen, setDriverModalOpen] = useState(false);
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [carrierModalOpen, setCarrierModalOpen] = useState(false);
  const [recipientModalOpen, setRecipientModalOpen] = useState(false);
  const [secondaryVehicleModalOpen, setSecondaryVehicleModalOpen] =
    useState(false);
  const [dispatcherModalOpen, setDispatcherModalOpen] = useState(false);
  const [currentDetail, setCurrentDetail] = useState<DetailRow>({
    index: "",
    product_id: 0,
    description: "",
    quantity: "",
    unit_measure: "UND",
    weight: "",
  });

  // Estado para pedido seleccionado
  const [loadingOrder, setLoadingOrder] = useState(false);
  const [hasNoPendingDetails, setHasNoPendingDetails] = useState(false);
  const [showExtraVehicleFields, setShowExtraVehicleFields] = useState(false);
  const [showDocumentFields, setShowDocumentFields] = useState(false);

  const form = useForm({
    resolver: zodResolver(guideSchema) as any,
    defaultValues: {
      ...defaultValues,
      transport_modality: defaultValues.transport_modality || "PRIVADO",
      remittent_id: "1860",
    },
    mode: "onChange",
  });

  const transportModality = form.watch("transport_modality");
  const orderId = form.watch("order_id");
  const saleId = form.watch("sale_id");
  const purchaseId = form.watch("purchase_id");
  const warehouseDocumentId = form.watch("warehouse_document_id");
  const driverId = form.watch("driver_id");
  const vehicleId = form.watch("vehicle_id");
  const recipientId = form.watch("recipient_id");

  // Cargar orden cuando se selecciona y llenar detalles automáticamente con los pendientes
  useEffect(() => {
    const loadOrder = async () => {
      if (orderId && orderId !== "") {
        // En modo edición, no consultar si el pedido no cambió respecto al original
        if (orderId === initialOrderId.current) return;
        // Limpiar otros documentos seleccionados
        if (saleId) form.setValue("sale_id", "");
        if (purchaseId) form.setValue("purchase_id", "");
        if (warehouseDocumentId) form.setValue("warehouse_document_id", "");

        setLoadingOrder(true);
        setHasNoPendingDetails(false);
        try {
          const response = await getPendingOrderDetails(Number(orderId));

          // Llenar automáticamente los detalles con los productos pendientes del pedido
          if (response.data && response.data.pending_details) {
            // Verificar si hay detalles pendientes
            if (response.data.pending_details.length === 0) {
              setHasNoPendingDetails(true);
              setDetails([]);
            } else {
              setHasNoPendingDetails(false);
              const orderDetails: DetailRow[] =
                response.data.pending_details.map((detail, index) => ({
                  index: index.toString(),
                  product_id: detail.product_id,
                  product_name: detail.product_name,
                  description: detail.product_name,
                  quantity: detail.quantity_pending.toString(),
                  unit_measure: "UND",
                  weight: "0",
                }));
              setDetails(orderDetails);
            }

            // Si el pedido tiene driver_id en el objeto order, establecerlo
            const orderData = response.data.order as any;
            if (orderData.driver_id) {
              form.setValue("driver_id", orderData.driver_id.toString());
            }

            // Setear el recipient_id con el customer_id del pedido
            if (response.data.order?.customer?.id) {
              form.setValue(
                "recipient_id",
                response.data.order.customer.id.toString(),
              );
            }
          }
        } catch (error) {
          const data = isAxiosError(error) ? error.response?.data : undefined;
          // "message" suele ser genérico: el motivo real viene en "errors"
          const reasons = Object.values(data?.errors ?? {})
            .flat()
            .join(" ");
          errorToast(reasons || data?.message || "No se pudo cargar el pedido");
          setHasNoPendingDetails(false);
          // Que no queden los productos del pedido elegido antes
          if (mode === "create") setDetails([]);
        } finally {
          setLoadingOrder(false);
        }
      } else {
        // Si se deselecciona el pedido, limpiar los detalles
        setHasNoPendingDetails(false);
        if (mode === "create") {
          setDetails([]);
        }
      }
    };

    loadOrder();
  }, [orderId, mode]);

  // Cargar venta cuando se selecciona y setear el recipient_id y detalles
  useEffect(() => {
    const loadSale = async () => {
      if (saleId && saleId !== "") {
        // No recargar si el ID no cambió respecto al inicial (edición o duplicación)
        if (saleId === initialSaleId.current) return;
        // Limpiar otros documentos seleccionados
        if (orderId) form.setValue("order_id", "");
        if (purchaseId) form.setValue("purchase_id", "");
        if (warehouseDocumentId) form.setValue("warehouse_document_id", "");

        try {
          const response = await findSaleById(Number(saleId));

          // Setear el recipient_id con el customer_id de la venta
          if (response.data?.customer_id) {
            form.setValue("recipient_id", response.data.customer_id.toString());
          }

          // Llenar automáticamente los detalles con los productos de la venta
          if (response.data?.details && response.data.details.length > 0) {
            const saleDetails: DetailRow[] = response.data.details.map(
              (detail, index) => ({
                index: index.toString(),
                product_id: detail.product_id,
                product_name: detail.product?.name || "N/A",
                description: detail.product?.name || "N/A",
                quantity: detail.quantity.toString(),
                unit_measure: "UND",
                weight: "0",
              }),
            );
            setDetails(saleDetails);
          }
        } catch (error) {
          console.error("Error loading sale:", error);
        }
      } else {
        // Si se deselecciona la venta, limpiar los detalles solo en modo create
        if (mode === "create") {
          setDetails([]);
        }
      }
    };

    loadSale();
  }, [saleId, form, mode]);

  // Cargar compra cuando se selecciona y llenar detalles
  useEffect(() => {
    const loadPurchase = async () => {
      if (purchaseId && purchaseId !== "") {
        // No recargar si el ID no cambió respecto al inicial (edición o duplicación)
        if (purchaseId === initialPurchaseId.current) return;
        // Limpiar otros documentos seleccionados
        if (orderId) form.setValue("order_id", "");
        if (saleId) form.setValue("sale_id", "");
        if (warehouseDocumentId) form.setValue("warehouse_document_id", "");

        try {
          const response = await findPurchaseById(Number(purchaseId));

          // Llenar automáticamente los detalles con los productos de la compra
          if (response.data?.details && response.data.details.length > 0) {
            const purchaseDetails: DetailRow[] = response.data.details.map(
              (detail, index) => ({
                index: index.toString(),
                product_id: detail.product_id,
                product_name: detail.product_name,
                description: detail.product_name,
                quantity: detail.quantity.toString(),
                unit_measure: "UND",
                weight: "0",
              }),
            );
            setDetails(purchaseDetails);
          }
        } catch (error) {
          console.error("Error loading purchase:", error);
        }
      } else {
        // Si se deselecciona la compra, limpiar los detalles solo en modo create
        if (mode === "create") {
          setDetails([]);
        }
      }
    };

    loadPurchase();
  }, [purchaseId, mode]);

  // Cargar documento de almacén cuando se selecciona y llenar detalles
  useEffect(() => {
    const loadWarehouseDocument = async () => {
      if (warehouseDocumentId && warehouseDocumentId !== "") {
        // No recargar si el ID no cambió respecto al inicial (edición o duplicación)
        if (warehouseDocumentId === initialWarehouseDocumentId.current) return;
        // Limpiar otros documentos seleccionados
        if (orderId) form.setValue("order_id", "");
        if (saleId) form.setValue("sale_id", "");
        if (purchaseId) form.setValue("purchase_id", "");

        try {
          const response = await findWarehouseDocumentById(
            Number(warehouseDocumentId),
          );

          // Llenar automáticamente los detalles con los productos del documento
          if (response.data?.details && response.data.details.length > 0) {
            const warehouseDocDetails: DetailRow[] = response.data.details.map(
              (detail, index) => ({
                index: index.toString(),
                product_id: detail.product_id,
                product_name: detail.product_name,
                description: detail.product_name,
                quantity: detail.quantity.toString(),
                unit_measure: "UND",
                weight: "0",
              }),
            );
            setDetails(warehouseDocDetails);
          }
        } catch (error) {
          console.error("Error loading warehouse document:", error);
        }
      } else {
        // Si se deselecciona el documento, limpiar los detalles solo en modo create
        if (mode === "create") {
          setDetails([]);
        }
      }
    };

    loadWarehouseDocument();
  }, [warehouseDocumentId, mode]);

  // Autocompletar campos del conductor cuando se selecciona
  useEffect(() => {
    if (!driverId || driverId === "") return;
    findPersonById(Number(driverId))
      .then((response) => {
        const driver = response.data;
        if (driver?.number_document) {
          form.setValue("driver_license", driver.driver_license ?? "");
        }
      })
      .catch(console.error);
  }, [driverId]);

  // Autocompletar campos del vehículo cuando se selecciona
  useEffect(() => {
    if (!vehicleId || vehicleId === "") return;
    getVehicleById(Number(vehicleId))
      .then((response) => {
        const vehicle = response.data;
        if (vehicle) {
          form.setValue("vehicle_plate", vehicle.plate || "");
          form.setValue("vehicle_brand", vehicle.brand || "-");
          form.setValue("vehicle_model", vehicle.model || "-");
          form.setValue("vehicle_mtc", vehicle.mtc || "-");
        }
      })
      .catch(console.error);
  }, [vehicleId]);

  // Establecer fechas automáticamente
  useEffect(() => {
    const today = new Date();
    const formattedDate = format(today, "yyyy-MM-dd");
    if (!form.getValues("issue_date")) {
      form.setValue("issue_date", formattedDate);
    }
    if (!form.getValues("transfer_date")) {
      form.setValue("transfer_date", formattedDate);
    }
  }, [form]);

  // Cargar detalles existentes en modo edición o duplicación
  useEffect(() => {
    if (defaultValues.details && defaultValues.details.length > 0) {
      const formattedDetails = defaultValues.details.map(
        (detail: any, index: number) => ({
          index: index.toString(),
          product_id: detail.product_id || 0,
          product_name: detail.description || "",
          description: detail.description || "",
          quantity: detail.quantity?.toString() || "",
          unit_measure: detail.unit_measure || "UND",
          weight: detail.weight?.toString() || "",
        }),
      );
      setDetails(formattedDetails);
    }
  }, []);

  // Sincronizar details con el form cuando cambien
  useEffect(() => {
    if (details.length > 0) {
      const formatted = details.map((detail) => ({
        product_id: detail.product_id.toString(),
        description: detail.description || detail.product_name || "",
        quantity: Number(detail.quantity),
        unit_measure: detail.unit_measure,
        weight: Number(detail.weight || 0),
      }));

      // Solo actualizar si realmente hay cambios
      const currentFormDetails = form.getValues("details") || [];
      if (JSON.stringify(currentFormDetails) !== JSON.stringify(formatted)) {
        form.setValue("details", formatted as any, { shouldValidate: false });
      }
    } else {
      // Si no hay details, limpiar el form
      form.setValue("details", [], { shouldValidate: false });
    }
  }, [details, form]);

  // Calcular automáticamente el peso total cuando cambien los detalles
  useEffect(() => {
    if (details.length > 0) {
      const totalWeight = details.reduce(
        (sum, detail) => sum + Number(detail.weight || 0),
        0,
      );

      // Actualizar el total_weight solo si cambió
      const currentTotalWeight = form.getValues("total_weight");
      if (currentTotalWeight !== totalWeight && totalWeight > 0) {
        form.setValue("total_weight", totalWeight, { shouldValidate: false });
      }
    }
  }, [details, form]);

  const handleAddDetail = () => {
    if (!currentDetail.product_id || !currentDetail.quantity) {
      errorToast("Seleccione producto y cantidad");
      return;
    }

    const detailToSave: DetailRow = {
      ...currentDetail,
      description:
        currentDetail.description || currentDetail.product_name || "",
    };

    console.log(
      "Adding/updating detail:",
      detailToSave,
      "Editing index:",
      editingDetailIndex,
    );

    if (editingDetailIndex !== null) {
      const updatedDetails = [...details];
      updatedDetails[editingDetailIndex] = detailToSave;
      setDetails(updatedDetails);
      setEditingDetailIndex(null);
    } else {
      setDetails([...details, detailToSave]);
    }

    setCurrentDetail({
      index: "",
      product_id: 0,
      description: "",
      quantity: "",
      unit_measure: "UND",
      weight: "",
    });
  };

  const handleEditDetail = (index: number) => {
    setCurrentDetail(details[index]);
    setEditingDetailIndex(index);
  };

  const handleDeleteDetail = (index: number) => {
    setDetails(details.filter((_, i) => i !== index));
  };

  const handleFormSubmit = (data: any) => {
    const hasCurrentDetail =
      currentDetail.product_id && currentDetail.quantity?.trim() !== "";
    const effectiveDetails =
      details.length > 0 ? details : hasCurrentDetail ? [currentDetail] : [];

    if (effectiveDetails.length === 0) {
      alert("Debe agregar al menos un detalle");
      return;
    }

    const formattedDetails = effectiveDetails.map((detail) => ({
      product_id: Number(detail.product_id),
      description: detail.description,
      quantity: Number(detail.quantity),
      unit_measure: detail.unit_measure,
      weight: Number(detail.weight || 0),
    }));

    const payload: GuideSchema = {
      ...data,
      details: formattedDetails,
      // Limpiar campos según modalidad de transporte
      ...(data.transport_modality === "PRIVADO"
        ? { carrier_id: undefined }
        : { driver_id: undefined, vehicle_id: undefined, secondary_vehicle_id: undefined }),
    };

    console.log("✅ Payload siendo enviado:", payload);
    console.log("✅ Details state:", details);
    console.log("✅ Form details value:", form.getValues("details"));
    onSubmit(payload);
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(handleFormSubmit)}
        className="space-y-6 w-full grid grid-cols-1 md:grid-cols-2 gap-x-4"
      >
        {/* Información General */}
        <GroupFormSection
          title="Información General"
          icon={Truck}
          cols={{ sm: 1, md: 2, lg: 3 }}
          gap="gap-3"
          className=""
        >
          <FormSelectAsync
            control={form.control}
            name="recipient_id"
            label="Destinatario"
            placeholder="Selecciona un destinatario"
            useQueryHook={useClients}
            mapOptionFn={(client) => ({
              value: client.id.toString(),
              label:
                client.business_name ||
                `${client.names} ${client.father_surname} ${client.mother_surname}`.trim(),
              description: client.business_name
                ? ""
                : `${client.names} ${client.father_surname} ${client.mother_surname}`.trim(),
            })}
            withValue
          >
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0 mb-[2px]"
              title="Crear destinatario"
              onClick={() => setRecipientModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </FormSelectAsync>

          <FormSelect
            control={form.control}
            name="warehouse_id"
            label="Almacén"
            placeholder="Seleccione un almacén"
            options={warehouses.map((warehouse) => ({
              value: warehouse.id.toString(),
              label: warehouse.name,
              description: warehouse.address,
            }))}
            autoSelectSingle
          />

          <FormSelect
            control={form.control}
            name="motive_id"
            label="Motivo de Traslado"
            placeholder="Seleccione un motivo"
            options={motives.map((motive) => ({
              value: motive.id.toString(),
              label: motive.name,
              description: motive.code,
            }))}
            withValue
          />

          <FormSelect
            control={form.control}
            name="transport_modality"
            label="Modalidad de Transporte"
            placeholder="Seleccione modalidad"
            options={MODALITIES.map((mod) => ({
              value: mod.value,
              label: mod.label,
            }))}
          />

          <DatePickerFormField
            control={form.control}
            name="issue_date"
            label="Fecha de Emisión"
          />

          <DatePickerFormField
            control={form.control}
            name="transfer_date"
            label="Fecha de Traslado"
          />

          <FormSelect
            control={form.control}
            name="destination_warehouse_id"
            label="Almacén Destino"
            placeholder="Selecciona un almacén"
            options={warehouses.map((warehouse) => ({
              value: warehouse.id.toString(),
              label: warehouse.name,
              description: warehouse.address,
            }))}
          />

          <Separator className="col-span-full" />

          <FormInput
            control={form.control}
            name="order"
            label="Orden de Pedido"
            placeholder="Ej: OC-00123"
            uppercase
            optional
            maxLength={100}
          />

          <div className="relative">
            <FormSelectAsync
              control={form.control}
              name="order_id"
              label="Pedido"
              placeholder="Seleccione un pedido"
              useQueryHook={useOrder}
              mapOptionFn={(order: OrderResource) => ({
                value: order.id.toString(),
                label: `#${order.order_number} - ${order.customer.full_name}`,
                description: `Fecha: ${order.order_date}`,
              })}
              withValue
            />
            {loadingOrder && (
              <div className="absolute right-2 top-9">
                <Loader className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            )}
            {hasNoPendingDetails && orderId && (
              <Badge variant="amber-outline">Sin productos pendientes</Badge>
            )}
          </div>
          <div className="col-span-full">
            <button
              type="button"
              onClick={() => setShowDocumentFields((v) => !v)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {showDocumentFields ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
              {showDocumentFields ? "Ocultar documentos asociados" : "Mostrar documentos asociados"}
            </button>
          </div>

          {showDocumentFields && (
            <>
              <FormSelectAsync
                control={form.control}
                name="sale_id"
                label="Venta"
                placeholder="Selecciona una venta"
                useQueryHook={useSalesByNumber}
                mapOptionFn={(sale: SaleResource) => ({
                  value: sale.id.toString(),
                  label: sale.sequential_number || `Venta #${sale.id}`,
                  description: sale.customer.full_name,
                })}
                withValue
              />

              <FormSelectAsync
                control={form.control}
                name="purchase_id"
                label="Compra"
                placeholder="Selecciona una compra"
                useQueryHook={usePurchases}
                mapOptionFn={(purchase: PurchaseResource) => ({
                  value: purchase.id.toString(),
                  label: purchase.document_number || `Compra #${purchase.id}`,
                  description: purchase.supplier_fullname,
                })}
                withValue
              />

              <FormSelectAsync
                control={form.control}
                name="warehouse_document_id"
                label="Documento Almacén"
                placeholder="Selecciona un documento"
                useQueryHook={useWarehouseDocuments}
                mapOptionFn={(warehouseDocument: WarehouseDocumentResource) => ({
                  value: warehouseDocument.id.toString(),
                  label: `${warehouseDocument.document_type} - ${warehouseDocument.document_number}`,
                  description: warehouseDocument.warehouse_name,
                })}
                withValue
              />
            </>
          )}

          <FormField
            control={form.control}
            name="observations"
            render={({ field }) => (
              <FormItem className="col-span-full">
                <FormLabel>Observaciones</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Observaciones"
                    {...field}
                    value={field.value || ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </GroupFormSection>

        {/* Transporte y Direcciones */}
        <GroupFormSection
          title="Transporte y Direcciones"
          icon={Truck}
          cols={{ sm: 1, md: 2 }}
          gap="gap-3"
        >
          {transportModality !== "PRIVADO" && (
            <FormSelectAsync
              control={form.control}
              name="carrier_id"
              label="Transportista"
              placeholder="Seleccione un transportista"
              useQueryHook={useCarriers}
              mapOptionFn={(carrier) => ({
                value: carrier.id.toString(),
                label:
                  carrier.business_name ||
                  `${carrier.names} ${carrier.father_surname} ${carrier.mother_surname}`.trim(),
              })}
            >
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0 mb-[2px]"
                title="Crear transportista"
                onClick={() => setCarrierModalOpen(true)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </FormSelectAsync>
          )}

          {transportModality === "PRIVADO" && (
            <>
              <div className="flex gap-2 items-end">
                <div className="flex-1">
                  <FormSelectAsync
                    control={form.control}
                    name="driver_id"
                    label="Conductor"
                    placeholder="Seleccione un conductor"
                    useQueryHook={useDrivers}
                    mapOptionFn={(driver) => ({
                      value: driver.id.toString(),
                      label:
                        driver.business_name ||
                        `${driver.names} ${driver.father_surname} ${driver.mother_surname}`.trim(),
                      description: driver.number_document || "",
                    })}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0 mb-[2px]"
                  title="Crear conductor"
                  onClick={() => setDriverModalOpen(true)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              <FormSelectAsync
                control={form.control}
                name="vehicle_id"
                label="Vehículo"
                placeholder="Seleccione un vehículo"
                useQueryHook={useVehicles}
                mapOptionFn={(vehicle) => ({
                  value: vehicle.id.toString(),
                  label: vehicle.plate,
                  description: `${vehicle.brand} ${vehicle.model}`,
                })}
              >
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="shrink-0 mb-[2px]"
                  title="Crear vehículo"
                  onClick={() => setVehicleModalOpen(true)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </FormSelectAsync>

              <FormInput
                control={form.control}
                name="driver_license"
                label="Licencia del Conductor"
                placeholder="Ej: B12345678"
                optional
                maxLength={30}
                uppercase
              />

              <FormInput
                control={form.control}
                name="vehicle_plate"
                label="Placa del Vehículo"
                placeholder="Ej: ABC-123"
                maxLength={20}
                uppercase
              />

              <div className="col-span-full">
                <button
                  type="button"
                  onClick={() => setShowExtraVehicleFields((v) => !v)}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showExtraVehicleFields ? (
                    <ChevronUp className="h-3 w-3" />
                  ) : (
                    <ChevronDown className="h-3 w-3" />
                  )}
                  {showExtraVehicleFields ? "Ocultar datos adicionales del vehículo" : "Mostrar datos adicionales del vehículo"}
                </button>
              </div>

              {showExtraVehicleFields && (
                <>
                  <FormInput
                    control={form.control}
                    name="vehicle_brand"
                    label="Marca del Vehículo"
                    placeholder="Ej: Toyota"
                    optional
                    maxLength={100}
                    uppercase
                  />

                  <FormInput
                    control={form.control}
                    name="vehicle_model"
                    label="Modelo del Vehículo"
                    placeholder="Ej: Hilux"
                    optional
                    maxLength={100}
                    uppercase
                  />

                  <FormInput
                    control={form.control}
                    name="vehicle_mtc"
                    label="Certificado MTC"
                    placeholder="Ej: MTC123456"
                    optional
                    maxLength={50}
                    uppercase
                  />
                </>
              )}
            </>
          )}

          <Separator className="col-span-full" />

          {/* Inputs ocultos para registrar los campos de dirección en RHF */}
          <input type="hidden" {...form.register("origin_address_id")} />
          <input type="hidden" {...form.register("destination_address_id")} />
          <input type="hidden" {...form.register("origin_address")} />
          <input type="hidden" {...form.register("destination_address")} />
          <input type="hidden" {...form.register("origin_ubigeo_id")} />
          <input type="hidden" {...form.register("destination_ubigeo_id")} />

          <div className="col-span-full">
            <AddressPickerField
              personId={1860}
              value={form.watch("origin_address_id") || ""}
              onChange={(addressId, address) => {
                form.setValue("origin_address_id", addressId, { shouldValidate: true });
                form.setValue("origin_address", address.direccion, { shouldValidate: true });
                form.setValue("origin_ubigeo_id", address.district.id.toString(), { shouldValidate: true });
              }}
              label="Dirección de Origen"
              personLabel="remitente"
            />
          </div>

          <div className="col-span-full">
            <AddressPickerField
              personId={recipientId ? Number(recipientId) : null}
              value={form.watch("destination_address_id") || ""}
              onChange={(addressId, address) => {
                form.setValue("destination_address_id", addressId, { shouldValidate: true });
                form.setValue("destination_address", address.direccion, { shouldValidate: true });
                form.setValue("destination_ubigeo_id", address.district.id.toString(), { shouldValidate: true });
              }}
              label="Dirección de Destino"
              personLabel="destinatario"
            />
          </div>
          <Separator className="col-span-full" />

          {transportModality === "PRIVADO" && (
            <div className="flex gap-2 items-end">
              <div className="flex-1">
                <FormSelectAsync
                  control={form.control}
                  name="secondary_vehicle_id"
                  label="Vehículo Secundario (Opcional)"
                  placeholder="Seleccione un vehículo secundario"
                  useQueryHook={useVehicles}
                  mapOptionFn={(vehicle) => ({
                    value: vehicle.id.toString(),
                    label: vehicle.plate,
                    description: `${vehicle.brand} ${vehicle.model}`,
                  })}
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0 mb-[2px]"
                title="Crear vehículo secundario"
                onClick={() => setSecondaryVehicleModalOpen(true)}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <FormSelectAsync
                control={form.control}
                name="dispatcher_id"
                label="Despachador (Opcional)"
                placeholder="Seleccione un despachador"
                useQueryHook={useSuppliers}
                mapOptionFn={(supplier) => ({
                  value: supplier.id.toString(),
                  label:
                    supplier.business_name ||
                    `${supplier.names} ${supplier.father_surname} ${supplier.mother_surname}`.trim(),
                })}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0 mb-[2px]"
              title="Crear despachador"
              onClick={() => setDispatcherModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </GroupFormSection>

        {/* Detalles de Productos */}
        <GroupFormSection
          title="Detalles de Productos"
          icon={Truck}
          cols={{ sm: 1, md: 3 }}
          className="col-span-full"
        >
          <FormField
            control={form.control}
            name="details"
            render={() => (
              <FormItem className="col-span-full">
                <div className="space-y-4">
                  {/* Formulario para agregar detalles */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-6 p-4 rounded-lg">
                    <SearchableSelectAsync
                      label="Producto"
                      useQueryHook={useProduct}
                      mapOptionFn={(product) => ({
                        value: product.id.toString(),
                        label: product.name,
                        description: product.brand_name,
                      })}
                      withValue
                      value={currentDetail.product_id.toString()}
                      onChange={(value) => {
                        setCurrentDetail({
                          ...currentDetail,
                          product_id: Number(value),
                        });
                      }}
                      onValueChange={(value, item) => {
                        setCurrentDetail({
                          ...currentDetail,
                          product_id: Number(value),
                          product_name: item?.name || "",
                          description: item?.name || "",
                        });
                      }}
                      preloadItemId={
                        currentDetail.product_id > 0
                          ? currentDetail.product_id.toString()
                          : undefined
                      }
                      placeholder="Selecciona un producto"
                      classNameDiv="md:col-span-2"
                      buttonSize="default"
                    />

                    <FormInput
                      name="quantity"
                      label="Cantidad"
                      value={currentDetail.quantity}
                      type="number"
                      min={0}
                      onChange={(e) =>
                        setCurrentDetail({
                          ...currentDetail,
                          quantity: e.target.value,
                        })
                      }
                    />

                    <SearchableSelect
                      label="Unidad"
                      options={UNIT_MEASUREMENTS.map((unit) => ({
                        value: unit.value,
                        label: unit.label,
                      }))}
                      value={currentDetail.unit_measure}
                      onChange={(value) =>
                        setCurrentDetail({
                          ...currentDetail,
                          unit_measure: value,
                        })
                      }
                      buttonSize="default"
                      placeholder="Selecciona unidad"
                    />

                    <FormInput
                      name="weight"
                      label="Peso"
                      value={currentDetail.weight}
                      type="number"
                      min={0}
                      placeholder="Ej: 10.5"
                      onChange={(e) =>
                        setCurrentDetail({
                          ...currentDetail,
                          weight: e.target.value,
                        })
                      }
                    />

                    <div className="flex items-end">
                      <Button
                        type="button"
                        onClick={handleAddDetail}
                        className="w-full"
                        disabled={
                          !currentDetail.product_id || !currentDetail.quantity
                        }
                      >
                        {editingDetailIndex !== null ? (
                          <>
                            <Pencil className="mr-2 h-4 w-4" />
                            Actualizar
                          </>
                        ) : (
                          <>
                            <Plus className="mr-2 h-4 w-4" />
                            Agregar
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {/* Tabla de detalles */}
                  {details.length > 0 && (
                    <DataTable
                      columns={createDetailColumns(
                        handleEditDetail,
                        handleDeleteDetail,
                      )}
                      data={details}
                      isLoading={false}
                      variant="ghost"
                    />
                  )}

                  {/* Campos de totales */}
                  {details.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 p-4 bg-muted/50 rounded-lg">
                      <FormInput
                        name="unit_quantity"
                        label="Cantidad de Unidades (Total)"
                        type="number"
                        readOnly
                        disabled
                        className="bg-muted "
                        value={details
                          .reduce(
                            (sum, detail) => sum + Number(detail.quantity || 0),
                            0,
                          )
                          .toString()}
                        min={0}
                      />

                      <FormInput
                        control={form.control}
                        name="total_weight"
                        label="Peso Total (Kg)"
                        type="number"
                        placeholder="Ej: 100"
                        min={0}
                      />

                      <FormInput
                        control={form.control}
                        name="total_packages"
                        label="Total de Paquetes"
                        type="number"
                        placeholder="Ej: 5"
                        min={0}
                      />
                    </div>
                  )}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </GroupFormSection>

        {/* <pre>
          <code>
            {JSON.stringify(form.formState.errors, null, 2)}
          </code>
        </pre> */}

        {/* Botones de Acción */}
        <div className="flex justify-end gap-4 col-span-full">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancelar
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader className="mr-2 h-4 w-4 animate-spin" />}
            {mode === "create" ? "Crear Guía" : "Actualizar Guía"}
          </Button>
        </div>
      </form>

      <DriverCreateModal
        open={driverModalOpen}
        onClose={() => setDriverModalOpen(false)}
      />

      <CarrierCreateModal
        open={carrierModalOpen}
        onClose={() => setCarrierModalOpen(false)}
      />

      <VehicleModal
        open={vehicleModalOpen}
        onClose={() => setVehicleModalOpen(false)}
        title={`Crear ${VEHICLE.MODEL.name}`}
        mode="create"
      />

      <ClientCreateModal
        open={recipientModalOpen}
        onClose={() => setRecipientModalOpen(false)}
      />

      <VehicleModal
        open={secondaryVehicleModalOpen}
        onClose={() => setSecondaryVehicleModalOpen(false)}
        title={`Crear ${VEHICLE.MODEL.name}`}
        mode="create"
      />

      <SupplierCreateModal
        open={dispatcherModalOpen}
        onClose={() => setDispatcherModalOpen(false)}
      />
    </Form>
  );
};

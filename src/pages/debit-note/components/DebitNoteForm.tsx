"use client";

import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/app/button";
import {
  debitNoteSchema,
  type DebitNoteSchema,
} from "../lib/debit-note.schema";
import { Trash2, Plus, Info } from "lucide-react";
import { FormSelect } from "@/components/FormSelect";
import {
  useSaleById,
  useSaleByIdForSelect,
  useSalesForCreditNote,
} from "@/pages/sale/lib/sale.hook";
import { FormSelectAsync } from "@/components/FormSelectAsync";
import type { SaleResource } from "@/pages/sale/lib/sale.interface";
import type { Option } from "@/lib/core.interface";
import { useSaleStore } from "@/pages/sale/lib/sales.store";
import { useAllWarehouses } from "@/pages/warehouse/lib/warehouse.hook";
import { useEffect, useState } from "react";
import { DatePickerFormField } from "@/components/DatePickerFormField";
import { GroupFormSection } from "@/components/GroupFormSection";
import type { DebitNoteReason } from "../lib/debit-note.interface";
import { DebitNoteSummary } from "./DebitNoteSummary";

const mapSaleOption = (sale: SaleResource): Option => ({
  value: sale.id.toString(),
  label: `${sale.sequential_number} - ${sale.customer_fullname}`,
  description: `Total: ${sale.currency} ${sale.total_amount}`,
});

interface DebitNoteFormProps {
  defaultValues: Partial<DebitNoteSchema>;
  onSubmit: (data: any) => void;
  onCancel?: () => void;
  isSubmitting?: boolean;
  mode?: "create" | "edit";
  debitNoteReasons: DebitNoteReason[];
}

export const DebitNoteForm = ({
  onCancel,
  defaultValues,
  onSubmit,
  isSubmitting = false,
  mode = "create",
  debitNoteReasons,
}: DebitNoteFormProps) => {
  const { data: warehouses } = useAllWarehouses();
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(
    defaultValues.sale_id || null
  );
  const { data: storedSale } = useSaleById(Number(selectedSaleId));
  // El store de ventas es global: ignorar una venta que no sea la seleccionada.
  const selectedSale =
    storedSale && String(storedSale.id) === selectedSaleId ? storedSale : null;

  // Al entrar y al salir, limpiar la venta que haya quedado cargada en el store.
  useEffect(() => {
    useSaleStore.getState().resetSale();
    return () => useSaleStore.getState().resetSale();
  }, []);

  const form = useForm({
    resolver: zodResolver(debitNoteSchema),
    defaultValues: {
      sale_id: "",
      warehouse_id: "",
      issue_date: "",
      debit_note_motive_id: "",
      observations: "",
      details: [
        {
          sale_detail_id: "",
          product_id: 0,
          concept: "",
          quantity: 0,
          unit_price: 0,
        },
      ],
      ...defaultValues,
    },
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "details",
  });

  // Preparar opciones para el selector de almacenes
  const warehouseOptions =
    warehouses?.map((warehouse) => ({
      value: warehouse.id.toString(),
      label: warehouse.name,
    })) || [];

  // Cuando se selecciona una venta, actualizar el estado y cargar detalles
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "sale_id" && value.sale_id) {
        setSelectedSaleId(value.sale_id);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  // Cargar todos los detalles de la venta seleccionada
  useEffect(() => {
    if (selectedSale && mode === "create") {
      // Limpiar detalles existentes
      form.setValue("details", []);

      // Cargar todos los detalles de la venta
      const saleDetails =
        selectedSale.details?.map((detail) => ({
          sale_detail_id: detail.id.toString(),
          product_id: detail.product_id,
          concept: detail.product.name ?? "",
          quantity: detail.quantity,
          unit_price: detail.unit_price,
        })) || [];

      form.setValue("details", saleDetails);
    }
  }, [selectedSale, mode, form]);

  // Preparar opciones de productos de la venta seleccionada
  const saleDetailOptions =
    selectedSale?.details?.map((detail) => ({
      value: detail.id.toString(),
      label: detail.product.name,
      description: `Cantidad: ${detail.quantity} - Precio: ${detail.unit_price}`,
      product_id: detail.product_id,
      quantity: detail.quantity,
      unit_price: detail.unit_price,
    })) || [];

  const handleAddDetail = () => {
    append({
      sale_detail_id: "",
      product_id: 0,
      concept: "",
      quantity: 0,
      unit_price: 0,
    });
  };

  const calculateSubtotal = () => {
    return fields.reduce((sum, _field, index) => {
      const quantity = form.watch(`details.${index}.quantity`) || 0;
      const unitPrice = form.watch(`details.${index}.unit_price`) || 0;
      return sum + (quantity * unitPrice);
    }, 0);
  };

  const calculateIGV = () => {
    return calculateSubtotal() * 0.18;
  };

  const calculateTotal = () => {
    return calculateSubtotal() + calculateIGV();
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid xl:grid-cols-3 gap-6 w-full">
        <div className="xl:col-span-2 space-y-4">
        <GroupFormSection
          title="Información de la Nota de Crédito"
          icon={Info}
          cols={{ sm: 1, md: 3 }}
        >
          <div className="md:col-span-3">
            <FormSelectAsync
              name="sale_id"
              label="Venta"
              placeholder="Seleccione la venta"
              control={form.control}
              useQueryHook={useSalesForCreditNote}
              mapOptionFn={mapSaleOption}
              disabled={mode === "edit"}
              preloadItemId={defaultValues.sale_id || undefined}
              useQueryByIdHook={useSaleByIdForSelect}
              withValue
            />
          </div>

          <FormSelect
            name="warehouse_id"
            label="Almacén"
            placeholder="Seleccione el almacén"
            options={warehouseOptions}
            control={form.control}
            withValue
          />
          <DatePickerFormField
            control={form.control}
            name="issue_date"
            label="Fecha de Emisión"
            placeholder="Seleccione la fecha"
            disabledRange={{
              after: new Date(),
            }}
          />

          <FormSelect
            name="debit_note_motive_id"
            label="Tipo de Nota de Crédito"
            placeholder="Seleccione el tipo"
            options={debitNoteReasons.map((reason) => ({
              value: reason.id.toString(),
              label: reason.name,
            }))}
            control={form.control}
          />

          <div className="md:col-span-3">
            <FormField
              control={form.control}
              name="observations"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observaciones</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Ingrese las observaciones de la nota de débito"
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </GroupFormSection>

        {/* Detalles */}
        <GroupFormSection
          title="Detalles de la Nota de Crédito"
          icon={Info}
          cols={{ sm: 1 }}
          headerExtra={
            <Button
              type="button"
              onClick={handleAddDetail}
              
              disabled={!selectedSaleId}
            >
              <Plus className="mr-2 h-4 w-4" />
              Agregar Detalle
            </Button>
          }
        >
          {fields.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No hay detalles agregados. Seleccione una venta y agregue
              detalles.
            </p>
          )}

          <div className="space-y-4">
            {fields.map((field, index) => (
              <div
                className="grid grid-cols-1 md:grid-cols-7 gap-4 items-end"
                key={field.id}
              >
                <div className="md:col-span-2">
                  <FormSelect
                    name={`details.${index}.sale_detail_id`}
                    label="Producto de la Venta"
                    placeholder="Seleccione el producto"
                    options={saleDetailOptions}
                    control={form.control}
                  />
                </div>

                <div className="md:col-span-2">
                  <FormField
                    control={form.control}
                    name={`details.${index}.concept`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Concepto</FormLabel>
                        <FormControl>
                          <Input placeholder="Ingrese el concepto" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name={`details.${index}.quantity`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cantidad</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.001"
                          placeholder="0"
                          {...field}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name={`details.${index}.unit_price`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Precio Unitario</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          {...field}
                          onChange={(e) =>
                            field.onChange(Number(e.target.value))
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  onClick={() => remove(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </GroupFormSection>

        {/* <pre>
          <code>{JSON.stringify(form.formState.errors, null, 2)}</code>
        </pre> */}
        </div>

        <DebitNoteSummary
          form={form}
          mode={mode}
          isSubmitting={isSubmitting}
          selectedSale={selectedSale || undefined}
          warehouses={warehouses || []}
          debitNoteReasons={debitNoteReasons}
          details={fields}
          calculateSubtotal={calculateSubtotal}
          calculateIGV={calculateIGV}
          calculateTotal={calculateTotal}
          onCancel={onCancel}
        />
      </form>
    </Form>
  );
};

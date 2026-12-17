"use client";

import { useForm } from "react-hook-form";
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
import {
  debitNoteSchema,
  type DebitNoteSchema,
} from "../lib/debit-note.schema";
import { Info } from "lucide-react";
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
      issue_date: "",
      debit_note_motive_id: "",
      details: [{ concept: "", quantity: 1, unit_price: 0 }],
      ...defaultValues,
    },
    mode: "onChange",
  });

  // Cuando se selecciona una venta, actualizar el estado
  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "sale_id" && value.sale_id) {
        setSelectedSaleId(value.sale_id);
      }
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const quantity = form.watch("details.0.quantity") || 0;
  const unitPrice = form.watch("details.0.unit_price") || 0;

  const calculateSubtotal = () => quantity * unitPrice;
  const calculateIGV = () => calculateSubtotal() * 0.18;
  const calculateTotal = () => calculateSubtotal() + calculateIGV();

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid xl:grid-cols-3 gap-6 w-full">
        <div className="xl:col-span-2 space-y-4">
          <GroupFormSection
            title="Información de la Nota de Débito"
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

            <DatePickerFormField
              control={form.control}
              name="issue_date"
              label="Fecha de Emisión"
              placeholder="Seleccione la fecha"
              disabledRange={{
                after: new Date(),
              }}
            />

            <div className="md:col-span-2">
              <FormSelect
                name="debit_note_motive_id"
                label="Tipo de Nota de Débito"
                placeholder="Seleccione el tipo"
                options={debitNoteReasons.map((reason) => ({
                  value: reason.id.toString(),
                  label: reason.name,
                }))}
                control={form.control}
              />
            </div>
          </GroupFormSection>

          <GroupFormSection
            title="Detalle de la Nota de Débito"
            icon={Info}
            cols={{ sm: 1, md: 4 }}
          >
            <div className="md:col-span-2">
              <FormField
                control={form.control}
                name="details.0.concept"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Concepto</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ej: Intereses por mora"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="details.0.quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cantidad</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.001"
                      placeholder="0"
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="details.0.unit_price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Precio Unitario</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...field}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </GroupFormSection>
        </div>

        <DebitNoteSummary
          form={form}
          mode={mode}
          isSubmitting={isSubmitting}
          selectedSale={selectedSale || undefined}
          debitNoteReasons={debitNoteReasons}
          details={[{ concept: form.watch("details.0.concept"), quantity, unit_price: unitPrice }]}
          calculateSubtotal={calculateSubtotal}
          calculateIGV={calculateIGV}
          calculateTotal={calculateTotal}
          onCancel={onCancel}
        />
      </form>
    </Form>
  );
};

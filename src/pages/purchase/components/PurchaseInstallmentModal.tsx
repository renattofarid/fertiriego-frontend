import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/app/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Loader } from "lucide-react";
import { usePurchaseInstallmentStore } from "../lib/purchase-installment.store";
import { errorToast, successToast } from "@/lib/core.function";

interface PurchaseInstallmentModalProps {
  open: boolean;
  onClose: () => void;
  purchaseId: number;
  installmentId?: number | null;
  isLetter?: boolean;
}

export function PurchaseInstallmentModal({
  open,
  onClose,
  purchaseId,
  installmentId,
  isLetter = false,
}: PurchaseInstallmentModalProps) {
  const {
    installment,
    fetchInstallment,
    createInstallment,
    updateInstallment,
    isSubmitting,
    resetInstallment,
  } = usePurchaseInstallmentStore();

  const [formData, setFormData] = useState({
    due_days: "",
    letter_number: "",
    due_date: "",
    amount: "",
  });

  const form = useForm({
    defaultValues: {
      due_days: "",
      letter_number: "",
      due_date: "",
      amount: "",
    },
  });

  useEffect(() => {
    if (installmentId) {
      fetchInstallment(installmentId);
    } else {
      resetInstallment();
      const empty = { due_days: "", letter_number: "", due_date: "", amount: "" };
      setFormData(empty);
      form.reset(empty);
    }
  }, [installmentId, fetchInstallment, resetInstallment, form]);

  useEffect(() => {
    if (installment && installmentId) {
      const newFormData = {
        due_days: installment.due_days?.toString() ?? "",
        letter_number: installment.letter_number ?? "",
        due_date: installment.due_date?.slice(0, 10) ?? "",
        amount: installment.amount,
      };
      setFormData(newFormData);
      form.reset(newFormData);
    }
  }, [installment, installmentId, form]);

  useEffect(() => {
    const subscription = form.watch((values) => {
      setFormData({
        due_days: values.due_days || "",
        letter_number: values.letter_number || "",
        due_date: values.due_date || "",
        amount: values.amount || "",
      });
    });
    return () => subscription.unsubscribe();
  }, [form]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const missing = isLetter
      ? !formData.letter_number.trim() || !formData.due_date
      : !formData.due_days;
    if (missing || !formData.amount) {
      errorToast("Por favor complete todos los campos");
      return;
    }

    const label = isLetter ? "Letra" : "Cuota";
    const payload = isLetter
      ? {
          letter_number: formData.letter_number.trim(),
          due_date: formData.due_date,
          amount: Number(formData.amount),
        }
      : {
          due_days: Number(formData.due_days),
          amount: Number(formData.amount),
        };

    try {
      if (installmentId) {
        await updateInstallment(installmentId, payload);
        successToast(`${label} actualizada exitosamente`);
      } else {
        await createInstallment({ purchase_id: purchaseId, ...payload });
        successToast(`${label} agregada exitosamente`);
      }

      onClose();
    } catch (error: any) {
      errorToast(
        error.response?.data?.message ||
          `Error al ${installmentId ? "actualizar" : "agregar"} la ${label.toLowerCase()}`
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            {installmentId ? "Editar" : "Agregar"} {isLetter ? "Letra" : "Cuota"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {isLetter ? (
              <>
            <FormField
              control={form.control}
              name="letter_number"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>N° de Letra</FormLabel>
                  <FormControl>
                    <Input placeholder="Ej: 001-2025" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="due_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha de Vencimiento</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

              </>
            ) : (
            <FormField
              control={form.control}
              name="due_days"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Días de Vencimiento</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      
                      placeholder="Ej: 30"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            )}

            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Monto</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      
                      placeholder="0.00"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                <Loader
                  className={`mr-2 h-4 w-4 ${!isSubmitting ? "hidden" : ""}`}
                />
                {isSubmitting ? "Guardando..." : "Guardar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

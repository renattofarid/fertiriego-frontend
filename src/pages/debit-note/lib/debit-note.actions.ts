import { api } from "@/lib/config";
import type {
  getDebitNoteProps,
  DebitNoteResponse,
  DebitNoteResourceById,
  DebitNoteReason,
} from "./debit-note.interface";
import type { AxiosRequestConfig } from "axios";
import type { DebitNoteSchema } from "./debit-note.schema";

export const getDebitNotes = async ({
  params,
}: getDebitNoteProps = {}): Promise<DebitNoteResponse> => {
  const config: AxiosRequestConfig = {
    params: {
      ...params,
    },
  };
  const response = await api.get("/debit-notes", config);
  return response.data;
};

export const getDebitNoteReasons = async ({
  params,
}: getDebitNoteProps = {}): Promise<DebitNoteReason[]> => {
  const config: AxiosRequestConfig = {
    params: {
      all: true,
      ...params,
    },
  };
  const response = await api.get("/debit-motives", config);
  return response.data;
};

export const getDebitNoteById = async (
  id: number
): Promise<DebitNoteResourceById> => {
  const response = await api.get(`/debit-notes/${id}`);
  return response.data;
};

// La nota de débito se envía con un único detalle libre (sin venta/producto).
const toPayload = (data: DebitNoteSchema) => ({
  sale_id: Number(data.sale_id),
  issue_date: data.issue_date,
  debit_note_motive_id: Number(data.debit_note_motive_id),
  details: data.details.map((detail) => ({
    sale_detail_id: null,
    product_id: null,
    concept: detail.concept,
    quantity: detail.quantity,
    unit_price: detail.unit_price,
  })),
});

export const createDebitNote = async (
  data: DebitNoteSchema
): Promise<DebitNoteResourceById> => {
  const response = await api.post("/debit-notes", toPayload(data));
  return response.data;
};

export const updateDebitNote = async (
  id: number,
  data: DebitNoteSchema
): Promise<DebitNoteResourceById> => {
  const response = await api.put(`/debit-notes/${id}`, toPayload(data));
  return response.data;
};

export const deleteDebitNote = async (id: number): Promise<void> => {
  await api.delete(`/debit-notes/${id}`);
};

"use client";

import { useEffect, useState } from "react";
import { useQuotations } from "../lib/quotation.hook";
import QuotationTable from "./QuotationTable";
import { getQuotationColumns } from "./QuotationColumns";
import { useQuotationStore } from "../lib/quotation.store";
import { useNavigate } from "react-router-dom";
import { QUOTATION, type QuotationResource } from "../lib/quotation.interface";
import { SimpleDeleteDialog } from "@/components/SimpleDeleteDialog";
import TitleComponent from "@/components/TitleComponent";
import PageWrapper from "@/components/PageWrapper";
import { Button } from "@/components/app/button";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import ExportButtons from "@/components/ExportButtons";
import { DEFAULT_PER_PAGE } from "@/lib/core.constants";
import DataTablePagination from "@/components/DataTablePagination";
import { useSidebar } from "@/components/ui/sidebar";
import QuoteDetailDrawer from "./QuoteDetailDrawer";
import { DateRangePickerFilter } from "@/components/DateRangePickerFilter";
import { format } from "date-fns";

export default function QuotationPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [issueDate, setIssueDate] = useState<{ from?: Date; to?: Date }>({});
  const [page, setPage] = useState(1);
  const [per_page, setPerPage] = useState(DEFAULT_PER_PAGE);
  const [openDelete, setOpenDelete] = useState(false);
  const [quotationToDelete, setQuotationToDelete] = useState<number | null>(
    null,
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedQuoteId, setSelectedQuoteId] = useState<number | null>(null);
  const [selectedQuotation, setSelectedQuotation] =
    useState<QuotationResource | null>(null);
  const { setOpen, setOpenMobile } = useSidebar();
  const { removeQuotation } = useQuotationStore();

  const { data, isLoading, refetch } = useQuotations({
    page,
    search,
    per_page,
    // Solo se envía el rango cuando están ambas fechas.
    ...(issueDate.from && issueDate.to
      ? {
          from: format(issueDate.from, "yyyy-MM-dd"),
          to: format(issueDate.to, "yyyy-MM-dd"),
        }
      : {}),
  });

  useEffect(() => {
    setPage(1);
  }, [search, per_page, issueDate]);

  useEffect(() => {
    setOpen(true);
    setOpenMobile(true);
  }, []);

  const handleEdit = (quotation: QuotationResource) => {
    navigate(`/cotizaciones/actualizar/${quotation.id}`);
  };

  const handleDelete = (id: number) => {
    setQuotationToDelete(id);
    setOpenDelete(true);
  };

  const handleViewDetails = (quotation: QuotationResource) => {
    setSelectedQuoteId(quotation.id);
    setSelectedQuotation(quotation);
    setIsDrawerOpen(true);
  };

  const handleDuplicate = (quotation: QuotationResource) => {
    navigate("/cotizaciones/agregar", { state: { duplicateFrom: quotation } });
  };

  const confirmDelete = async () => {
    if (quotationToDelete) {
      try {
        await removeQuotation(quotationToDelete);
        refetch();
        setOpenDelete(false);
        setQuotationToDelete(null);
      } catch (error) {
        console.error("Error al eliminar cotización", error);
      }
    }
  };

  const { MODEL, ICON } = QUOTATION;

  const columns = getQuotationColumns({
    onEdit: handleEdit,
    onDelete: handleDelete,
    onViewDetails: handleViewDetails,
    onDuplicate: handleDuplicate,
  });

  return (
    <PageWrapper>
      <div className="flex items-center justify-between">
        <TitleComponent
          title={MODEL.name}
          subtitle="Administrar todas las cotizaciones registradas en el sistema"
          icon={ICON}
        />
        <div className="flex items-center gap-2">
          <ExportButtons
            excelEndpoint="/quotation/export"
            excelFileName="cotizaciones.xlsx"
          />
          <Button  onClick={() => navigate("/cotizaciones/agregar")}>
            <Plus className="mr-2 h-4 w-4" />
            Nueva Cotización
          </Button>
        </div>
      </div>

      <QuotationTable
        columns={columns}
        data={data?.data || []}
        isLoading={isLoading}
      >
        <div className="flex items-center gap-2 mb-4">
          <Input
            placeholder="Buscar cotizaciones..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
          <DateRangePickerFilter
            dateFrom={issueDate.from}
            dateTo={issueDate.to}
            onDateChange={(from, to) => setIssueDate({ from, to })}
            placeholder="Fecha de emisión"
            className="w-fit"
          />
        </div>
      </QuotationTable>

      <DataTablePagination
        page={page}
        totalPages={data?.meta?.last_page || 1}
        onPageChange={setPage}
        per_page={per_page}
        setPerPage={setPerPage}
        totalData={data?.meta?.total || 0}
      />

      <SimpleDeleteDialog
        open={openDelete}
        onOpenChange={() => setOpenDelete(false)}
        onConfirm={confirmDelete}
      />

      <QuoteDetailDrawer
        quoteId={selectedQuoteId}
        initialQuotation={selectedQuotation}
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedQuoteId(null);
          setSelectedQuotation(null);
        }}
      />
    </PageWrapper>
  );
}

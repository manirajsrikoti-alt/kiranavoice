"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, FileText, MessageCircle, Phone, Printer, QrCode, RotateCcw, UserPlus, Users, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useKiranaStore } from "@/lib/store";
import { buildGstInvoiceData, buildWhatsAppBillUrl } from "@/lib/analytics";
import { speakIndianReply } from "./VoiceBar";

export function Modals() {
  const storeName = useKiranaStore((s) => s.storeName);
  const upiId = useKiranaStore((s) => s.upiId);
  const language = useKiranaStore((s) => s.language);
  const customers = useKiranaStore((s) => s.customers);
  const toast = useKiranaStore((s) => s.toast);
  const dismissToast = useKiranaStore((s) => s.dismissToast);
  const undoLastTransaction = useKiranaStore((s) => s.undoLastTransaction);
  const openQrModal = useKiranaStore((s) => s.openQrModal);

  const activeQr = useKiranaStore((s) => s.activeQr);
  const closeQrModal = useKiranaStore((s) => s.closeQrModal);
  const markQrPaid = useKiranaStore((s) => s.markQrPaid);

  const activeInvoiceTxn = useKiranaStore((s) => s.activeInvoiceTxn);
  const openInvoiceModal = useKiranaStore((s) => s.openInvoiceModal);
  const closeInvoiceModal = useKiranaStore((s) => s.closeInvoiceModal);

  const pendingDisambiguation = useKiranaStore((s) => s.pendingDisambiguation);
  const resolveAmbiguousCustomer = useKiranaStore((s) => s.resolveAmbiguousCustomer);
  const dismissDisambiguation = useKiranaStore((s) => s.dismissDisambiguation);

  const pendingNewItem = useKiranaStore((s) => s.pendingNewItem);
  const submitNewItemPrice = useKiranaStore((s) => s.submitNewItemPrice);
  const dismissNewItem = useKiranaStore((s) => s.dismissNewItem);

  const pendingNewCustomer = useKiranaStore((s) => s.pendingNewCustomer);
  const submitNewCustomerPhone = useKiranaStore((s) => s.submitNewCustomerPhone);
  const dismissNewCustomer = useKiranaStore((s) => s.dismissNewCustomer);

  const [newPrice, setNewPrice] = useState("");
  const [newPhone, setNewPhone] = useState("");

  const toastInvoice = toast?.invoiceTxn
    ? buildGstInvoiceData(
        toast.invoiceTxn,
        storeName,
        upiId,
        customers.find((c) => c.id === toast.invoiceTxn?.customerId)
      )
    : null;
  const activeInvoice = activeInvoiceTxn
    ? buildGstInvoiceData(
        activeInvoiceTxn,
        storeName,
        upiId,
        customers.find((c) => c.id === activeInvoiceTxn.customerId)
      )
    : null;

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      dismissToast();
    }, 5000);
    return () => clearTimeout(timer);
  }, [toast, dismissToast]);

  return (
    <>
      {toast && (
        <div className="fixed top-4 lg:top-6 inset-x-0 lg:pl-64 z-50 px-3 pointer-events-none">
          <div
            className={`max-w-xl mx-auto pointer-events-auto rounded-2xl border p-3.5 shadow-xl flex items-start justify-between gap-3 ${
              toast.uncertainNote
                ? "bg-amber-50 border-amber-300 text-amber-950"
                : "bg-emerald-50 border-emerald-300 text-emerald-950"
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {toast.uncertainNote ? (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-base font-bold leading-snug">{toast.title}</p>
                <p className="text-sm opacity-90 break-words">{toast.subtitle}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
              {toast.invoiceTxn && toastInvoice && (
                <>
                  <button
                    type="button"
                    onClick={() => openInvoiceModal(toast.invoiceTxn!)}
                    className="px-2.5 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1 hover:bg-indigo-700 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    GST Bill
                  </button>
                  <a
                    href={buildWhatsAppBillUrl(toastInvoice)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 hover:bg-emerald-700"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    WA Bill
                  </a>
                </>
              )}
              {toast.qrPayload && (
                <button
                  type="button"
                  onClick={() => openQrModal(toast.qrPayload!)}
                  className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1 hover:bg-emerald-700 cursor-pointer"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  QR
                </button>
              )}
              {toast.canUndo && (
                <button
                  type="button"
                  onClick={undoLastTransaction}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1 hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Undo
                </button>
              )}
              <button
                type="button"
                onClick={dismissToast}
                className="p-1.5 rounded-lg hover:bg-black/5"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingDisambiguation && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900">
                <Users className="w-5 h-5 text-amber-600" />
                <h2 className="text-lg font-bold">
                  Kaunsa &ldquo;{pendingDisambiguation.spokenQuery}&rdquo;?
                </h2>
              </div>
              <button
                type="button"
                onClick={dismissDisambiguation}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              Multiple customers match this name. Select the right khata:
            </p>

            <div className="space-y-2">
              {pendingDisambiguation.candidates.map((cust) => (
                <button
                  key={cust.id}
                  type="button"
                  onClick={async () => {
                    const reply = resolveAmbiguousCustomer(cust.id);
                    if (reply) await speakIndianReply(reply, false, language);
                  }}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 flex items-center justify-between transition"
                >
                  <div>
                    <p className="text-base font-bold text-slate-900">{cust.name}</p>
                    <p className="text-xs text-slate-500">
                      Phone ending ••••{cust.phone.slice(-4)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-rose-600">
                      ₹{cust.totalUdhaar}
                    </p>
                    <p className="text-[11px] text-slate-500">Current Udhaar</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {pendingNewItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const parsed = Number(newPrice);
              if (!parsed || parsed <= 0) return;
              const reply = submitNewItemPrice(parsed);
              setNewPrice("");
              if (reply) await speakIndianReply(reply, false, language);
            }}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Naya Item: {pendingNewItem.itemName}
              </h2>
              <button
                type="button"
                onClick={dismissNewItem}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Selling rate per <strong>{pendingNewItem.unit}</strong> kya rakhna hai?
            </p>
            <input
              type="number"
              min="1"
              step="0.5"
              required
              autoFocus
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="e.g. 50"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-base hover:bg-emerald-700"
            >
              Save Rate &amp; Complete Entry
            </button>
          </form>
        </div>
      )}

      {pendingNewCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const reply = submitNewCustomerPhone(newPhone);
              setNewPhone("");
              if (reply) await speakIndianReply(reply, false, language);
            }}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900">
                <UserPlus className="w-5 h-5 text-emerald-600" />
                <h2 className="text-lg font-bold">
                  Naya Customer: {pendingNewCustomer.customerName}
                </h2>
              </div>
              <button
                type="button"
                onClick={dismissNewCustomer}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              WhatsApp reminder aur khata ke liye <strong>{pendingNewCustomer.customerName}</strong> ka 10-digit mobile number daalein
              {pendingNewCustomer.payload.amount
                ? ` (Udhaar: ₹${pendingNewCustomer.payload.amount})`
                : ""}
              :
            </p>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="tel"
                inputMode="numeric"
                pattern="[0-9]{10}"
                maxLength={10}
                autoFocus
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="e.g. 9876543210"
                className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={newPhone.length < 10}
                className="flex-1 py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
              >
                Save Number &amp; Add Udhaar
              </button>
              <button
                type="button"
                onClick={async () => {
                  const reply = submitNewCustomerPhone("");
                  setNewPhone("");
                  if (reply) await speakIndianReply(reply, false, language);
                }}
                className="px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
              >
                Skip
              </button>
            </div>
          </form>
        </div>
      )}

      {activeQr && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl space-y-4 text-center">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900">
                <QrCode className="w-5 h-5 text-emerald-600" />
                <h2 className="text-base font-bold truncate">{activeQr.title}</h2>
              </div>
              <button
                type="button"
                onClick={closeQrModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                aria-label="Close QR modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-3 px-4 rounded-2xl bg-slate-50 border border-slate-200 inline-flex flex-col items-center">
              <QRCodeSVG
                value={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(storeName)}&am=${activeQr.amount}&cu=INR&tn=${encodeURIComponent(activeQr.note || activeQr.title)}`}
                size={196}
                level="M"
                bgColor="#ffffff"
                fgColor="#0f172a"
              />
              <p className="text-2xl font-extrabold text-slate-900 mt-3 tabular-nums">
                ₹{activeQr.amount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{upiId}</p>
            </div>

            <button
              type="button"
              onClick={async () => {
                const reply = markQrPaid();
                if (reply) await speakIndianReply(reply, false, language);
              }}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition cursor-pointer"
            >
              Mark Paid (UPI Received)
            </button>
          </div>
        </div>
      )}

      {activeInvoice && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            id="gst-invoice-print"
            className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl space-y-4 text-slate-900 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Tax Invoice (GST)
                </p>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {activeInvoice.storeName}
                </h2>
                <p className="text-xs text-slate-500">
                  GSTIN: {activeInvoice.gstin} · UPI: {activeInvoice.upiId}
                </p>
              </div>
              <button
                type="button"
                onClick={closeInvoiceModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 no-print cursor-pointer"
                aria-label="Close GST invoice"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <p className="text-slate-500">Invoice No</p>
                <p className="font-bold">{activeInvoice.invoiceNo}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-500">Date</p>
                <p className="font-bold">{activeInvoice.dateStr}</p>
              </div>
              <div>
                <p className="text-slate-500">Customer</p>
                <p className="font-bold">{activeInvoice.customerName}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-500">Payment</p>
                <p className="font-bold text-emerald-700">{activeInvoice.paymentMode}</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-1.5 font-semibold">Item (HSN)</th>
                    <th className="py-1.5 font-semibold text-right">Qty</th>
                    <th className="py-1.5 font-semibold text-right">Taxable</th>
                    <th className="py-1.5 font-semibold text-right">GST 5%</th>
                    <th className="py-1.5 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeInvoice.lines.map((line, idx) => (
                    <tr key={idx}>
                      <td className="py-2 pr-2 font-semibold text-slate-800">
                        {line.name}{" "}
                        <span className="text-[10px] text-slate-400">({line.hsn})</span>
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        {line.qty} {line.unit}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        ₹{line.taxableValue}
                      </td>
                      <td className="py-2 text-right tabular-nums">
                        ₹{(line.cgst + line.sgst).toFixed(2)}
                      </td>
                      <td className="py-2 text-right font-bold tabular-nums">
                        ₹{line.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-slate-200 pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Taxable Subtotal</span>
                <span className="tabular-nums">₹{activeInvoice.taxableSubtotal}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>CGST (2.5%) + SGST (2.5%)</span>
                <span className="tabular-nums">
                  ₹{activeInvoice.totalCgst} + ₹{activeInvoice.totalSgst}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1">
                <span>Grand Total</span>
                <span className="tabular-nums">₹{activeInvoice.grandTotal}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 no-print">
              <a
                href={buildWhatsAppBillUrl(activeInvoice)}
                target="_blank"
                rel="noreferrer"
                className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                Send Bill on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => window.print()}
                className="py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Download / Print PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

-- =============================================================================
-- Hand-written constraints Prisma's schema language cannot express.
-- KEEP THESE when regenerating / squashing migrations.
-- =============================================================================

-- QA fix #4: at most one active quote revision per lead.
CREATE UNIQUE INDEX "Quote_one_active_per_lead" ON "Quote"("leadId") WHERE "isActive" = true;

-- QA fix #3: stock can never go negative, even if application code regresses.
ALTER TABLE "Product" ADD CONSTRAINT "Product_stock_non_negative" CHECK ("stock" >= 0);

-- QA fix #3: money is integer paise and non-negative (commission ledger is
-- intentionally excluded: reversals are negative entries).
ALTER TABLE "Product"   ADD CONSTRAINT "Product_money_non_negative"   CHECK ("pricePaise" >= 0 AND ("mrpPaise" IS NULL OR "mrpPaise" >= 0));
ALTER TABLE "RateCardItem" ADD CONSTRAINT "RateCardItem_money_non_negative" CHECK ("unitPricePaise" >= 0 AND "quantityPerBasis" >= 0 AND "retrofitSurchargeBps" >= 0);
ALTER TABLE "Quote"     ADD CONSTRAINT "Quote_money_non_negative"     CHECK ("subtotalPaise" >= 0 AND "discountPaise" >= 0 AND "taxablePaise" >= 0 AND "gstPaise" >= 0 AND "totalPaise" >= 0 AND "version" >= 1);
ALTER TABLE "QuoteItem" ADD CONSTRAINT "QuoteItem_money_non_negative" CHECK ("quantity" > 0 AND "unitPricePaise" >= 0 AND "lineTotalPaise" >= 0);
ALTER TABLE "Order"     ADD CONSTRAINT "Order_money_non_negative"     CHECK ("subtotalPaise" >= 0 AND "shippingPaise" >= 0 AND "taxablePaise" >= 0 AND "cgstPaise" >= 0 AND "sgstPaise" >= 0 AND "igstPaise" >= 0 AND "gstPaise" >= 0 AND "totalPaise" >= 0);
ALTER TABLE "Order"     ADD CONSTRAINT "Order_gst_split_consistent"   CHECK ("cgstPaise" + "sgstPaise" + "igstPaise" = "gstPaise" AND "taxablePaise" + "gstPaise" = "totalPaise");
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_money_non_negative" CHECK ("quantity" > 0 AND "unitPricePaise" >= 0 AND "taxablePaise" >= 0 AND "gstPaise" >= 0 AND "totalPaise" >= 0);
ALTER TABLE "Invoice"   ADD CONSTRAINT "Invoice_gst_split_consistent" CHECK ("cgstPaise" + "sgstPaise" + "igstPaise" = "gstPaise" AND "taxablePaise" + "gstPaise" = "totalPaise" AND "taxablePaise" >= 0);
ALTER TABLE "Invoice"   ADD CONSTRAINT "Invoice_number_max_16"        CHECK (char_length("invoiceNumber") <= 16);
ALTER TABLE "Payment"   ADD CONSTRAINT "Payment_amount_positive"      CHECK ("amountPaise" > 0);
ALTER TABLE "AmcPlan"   ADD CONSTRAINT "AmcPlan_money_non_negative"   CHECK ("pricePaise" >= 0 AND "intervalMonths" > 0);
ALTER TABLE "DocumentCounter" ADD CONSTRAINT "DocumentCounter_positive" CHECK ("value" >= 0);

-- QA fix #2: the dedup key may only be set on open IoT auto-alert tickets.
ALTER TABLE "SupportTicket" ADD CONSTRAINT "SupportTicket_open_alert_key_scope" CHECK (
  "openAlertKey" IS NULL
  OR ("source" = 'IOT_AUTO_ALERT' AND "status" IN ('OPEN', 'ACKNOWLEDGED', 'IN_PROGRESS'))
);

-- QA fix #7: topics are namespaced (exact per-project prefix is validated by Zod).
ALTER TABLE "Device" ADD CONSTRAINT "Device_mqtt_topic_namespace" CHECK ("mqttTopic" LIKE 'autrix/%' AND "mqttTopic" !~ '[+#]');

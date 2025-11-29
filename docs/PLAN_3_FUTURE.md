# 📋 PLAN 3: Future Enhancements

**Last Updated:** November 30, 2025  
**Status:** 📋 Planned

> **Note:** Lab workflow and test results are now covered in `PLAN_4_TEST_WORKFLOW.md`.

---

## 🎯 Priority 1: High (Next Up)

### 1. Test Results & Lab Workflow

**Status:** Moved to `PLAN_4_TEST_WORKFLOW.md` (Phase 2 & 3)

See PLAN_4 for:

- Lab technician workflow
- Test status management (IN_PROGRESS → IN_REVIEW → COMPLETE)
- Lab head review dashboard
- Report generation and delivery

### 2. Print Invoice Functionality

**Estimated Time:** 2-3 days

- [ ] Design printable invoice template
- [ ] Add print button to invoice modal
- [ ] Implement print preview
- [ ] Add hospital logo & branding
- [ ] Include payment receipt details

### 3. Payment Receipt Generation

**Estimated Time:** 2 days

- [ ] Design receipt template
- [ ] Add receipt generation on payment
- [ ] Store receipt reference in database

### 4. Basic Reporting

**Estimated Time:** 1 week

- [ ] Daily revenue report
- [ ] Monthly revenue report
- [ ] Doctor-wise appointment report
- [ ] Outstanding bills report
- [ ] Test order analytics (ordered vs declined rates)
- [ ] Export to PDF/Excel

---

## 🎯 Priority 2: Medium

### 5. Analytics Dashboard

**Estimated Time:** 1 week

- [ ] Real-time statistics cards
- [ ] Revenue charts (daily, weekly, monthly)
- [ ] Appointment trends
- [ ] Patient demographics
- [ ] Test completion rates
- [ ] Bill collection efficiency

### 6. Notification System

**Estimated Time:** 1 week

- [ ] SMS notifications (appointment reminders)
- [ ] Email notifications (receipts, reports)
- [ ] In-app notifications

### 7. Backup & Restore

**Estimated Time:** 3-4 days

- [ ] Automated daily backups
- [ ] Manual backup trigger
- [ ] Restore from backup

---

## 🎯 Priority 3: Long-term

### 8. IPD (Inpatient Department)

**Estimated Time:** 2-3 weeks

This is a major module that will include:

- [ ] Bed management
- [ ] Ward management
- [ ] Admission from OPD prescription (links to `needsHospitalization`)
- [ ] Daily rounds tracking
- [ ] Discharge summary
- [ ] IPD billing (uses existing polymorphic billing with `billableType: "HOSPITALIZATION"`)

### 9. Mobile Application

**Estimated Time:** 2-3 months

- [ ] Patient mobile app
- [ ] Doctor mobile app
- [ ] Admin mobile app

### 10. Multi-language Support

**Estimated Time:** 1 week

- [ ] English (default)
- [ ] Bengali
- [ ] Language switcher

---

## 🔧 Technical Debt

### High Priority

- [ ] Add unit tests (Jest + React Testing Library)
- [ ] Add integration tests (Playwright)
- [ ] API documentation generation

### Medium Priority

- [ ] Performance monitoring (Sentry)
- [ ] Code coverage reports
- [ ] Database query optimization

---

## 📝 Notes on Existing Architecture

### Polymorphic Billing Ready for IPD

The current billing system already supports IPD through the polymorphic pattern:

```typescript
billableType: "APPOINTMENT" | "TEST" | "HOSPITALIZATION"
billableId: string  // ID of the associated entity
```

When IPD is implemented:

- `billableType: "HOSPITALIZATION"` will link to hospitalization records
- The existing `PatientInvoiceModal` will work with IPD bills
- Bill context resolution in `getBillWithContextById` just needs a new case

### Test Results Schema Ready

The `test_results` table already exists with:

- Link to `test_orders`
- Result data (JSON)
- Status workflow (PENDING → COMPLETED → REVIEWED → RELEASED)
- `reviewedBy` field for reviewer tracking

---

**Previous:** See `PLAN_2_TEST_ORDERS.md` for test orders & billing implementation.  
**Related:** See `PLAN_4_TEST_WORKFLOW.md` for lab workflow and report system.

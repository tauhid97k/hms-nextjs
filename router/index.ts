import {
  callNextPatient,
  createAppointment,
  createAppointmentWithNewPatient,
  getAppointment,
  getAppointmentBills,
  getAppointmentPrescriptions,
  getAppointments,
  getQueue,
  updateAppointment,
  updateAppointmentStatus,
} from "./appointments";
import {
  getBill,
  getBills,
  getBillWithContext,
  getBillWithContextById,
  updateBillStatus,
} from "./bills";
import {
  createCategory,
  deleteCategory,
  getCategories,
  getCategory,
  updateCategory,
} from "./categories";
import {
  createDepartment,
  deleteDepartment,
  getDepartment,
  getDepartments,
  toggleDepartmentStatus,
  updateDepartment,
} from "./departments";
import {
  createDoctor,
  deleteDoctor,
  getDoctor,
  getDoctors,
  toggleDoctorAvailability,
  updateDoctor,
} from "./doctors";
import { createLab, deleteLab, getLab, getLabs, updateLab } from "./labs";
import { getMedicineInstructions } from "./medicineInstructions";
import {
  createMedicine,
  deleteMedicine,
  getMedicine,
  getMedicines,
  updateMedicine,
} from "./medicines";
import {
  createPatient,
  deletePatient,
  getPatient,
  getPatients,
  updatePatient,
} from "./patients";
import { getPaymentMethods } from "./paymentMethods";
import { createBulkPayment, createPayment } from "./payments";
import {
  createPrescription,
  deletePrescription,
  getAllPrescriptions,
  getPrescriptionByAppointment,
  getPrescriptionById,
  getPrescriptionForTestOrder,
  getPrescriptionsByPatient,
  searchPrescriptionsForSelect,
  updatePrescription,
} from "./prescriptions";
import {
  createSpecialization,
  deleteSpecialization,
  getSpecialization,
  getSpecializations,
  toggleSpecializationStatus,
  updateSpecialization,
} from "./specializations";
import {
  createTestOrdersFromPrescription,
  deleteTestOrder,
  getOrdersForPrescription,
  getTestOrders,
  getTestOrdersByBill,
  getTestOrdersByPrescription,
  getTestOrdersGroupedByBill,
  getTestOrdersGroupedByPrescription,
  getTestOrderWithBill,
  updateTestOrderStatus,
} from "./testOrders";
import {
  createTest,
  deleteTest,
  getTest,
  getTests,
  toggleTestStatus,
  updateTest,
} from "./tests";
import {
  createTemplate,
  deleteTemplate,
  getActiveTemplates,
  getDefaultTemplate,
  getTemplate,
  getTemplatesByTestType,
  getTestTypesWithTemplates,
  setDefaultTemplate,
  toggleTemplateStatus,
  updateTemplate,
} from "./testTemplates";

export const router = {
  categories: {
    getAll: getCategories,
    getOne: getCategory,
    create: createCategory,
    update: updateCategory,
    delete: deleteCategory,
  },
  departments: {
    getAll: getDepartments,
    getOne: getDepartment,
    create: createDepartment,
    update: updateDepartment,
    delete: deleteDepartment,
    toggleStatus: toggleDepartmentStatus,
  },
  specializations: {
    getAll: getSpecializations,
    getOne: getSpecialization,
    create: createSpecialization,
    update: updateSpecialization,
    delete: deleteSpecialization,
    toggleStatus: toggleSpecializationStatus,
  },
  patients: {
    getAll: getPatients,
    getOne: getPatient,
    create: createPatient,
    update: updatePatient,
    delete: deletePatient,
  },
  doctors: {
    getAll: getDoctors,
    getOne: getDoctor,
    create: createDoctor,
    update: updateDoctor,
    delete: deleteDoctor,
    toggleAvailability: toggleDoctorAvailability,
  },
  appointments: {
    getAll: getAppointments,
    getOne: getAppointment,
    getBills: getAppointmentBills,
    getPrescriptions: getAppointmentPrescriptions,
    create: createAppointment,
    createWithNewPatient: createAppointmentWithNewPatient,
    update: updateAppointment,
    updateStatus: updateAppointmentStatus,
    callNextPatient: callNextPatient,
    getQueue: getQueue,
  },
  bills: {
    getAll: getBills,
    getOne: getBill,
    getWithContext: getBillWithContext,
    getWithContextById: getBillWithContextById,
    updateStatus: updateBillStatus,
  },
  payments: {
    create: createPayment,
    createBulk: createBulkPayment,
  },
  paymentMethods: {
    getAll: getPaymentMethods,
  },
  medicines: {
    getAll: getMedicines,
    getOne: getMedicine,
    create: createMedicine,
    update: updateMedicine,
    delete: deleteMedicine,
  },
  medicineInstructions: {
    getAll: getMedicineInstructions,
  },
  prescriptions: {
    getAll: getAllPrescriptions,
    getOne: getPrescriptionById,
    create: createPrescription,
    update: updatePrescription,
    delete: deletePrescription,
    getByAppointment: getPrescriptionByAppointment,
    getByPatient: getPrescriptionsByPatient,
    forTestOrder: getPrescriptionForTestOrder,
    searchForSelect: searchPrescriptionsForSelect,
  },
  tests: {
    getAll: getTests,
    getOne: getTest,
    create: createTest,
    update: updateTest,
    delete: deleteTest,
    toggleStatus: toggleTestStatus,
  },
  labs: {
    getAll: getLabs,
    getOne: getLab,
    create: createLab,
    update: updateLab,
    delete: deleteLab,
  },
  testOrders: {
    getAll: getTestOrders,
    getGrouped: getTestOrdersGroupedByBill,
    getGroupedByPrescription: getTestOrdersGroupedByPrescription,
    getOrdersForPrescription: getOrdersForPrescription,
    getOne: getTestOrderWithBill,
    getByBill: getTestOrdersByBill,
    getByPrescription: getTestOrdersByPrescription,
    createFromPrescription: createTestOrdersFromPrescription,
    updateStatus: updateTestOrderStatus,
    delete: deleteTestOrder,
  },
  testTemplates: {
    getGrouped: getTestTypesWithTemplates,
    getByTestType: getTemplatesByTestType,
    getOne: getTemplate,
    getDefault: getDefaultTemplate,
    getActive: getActiveTemplates,
    create: createTemplate,
    update: updateTemplate,
    setDefault: setDefaultTemplate,
    toggleStatus: toggleTemplateStatus,
    delete: deleteTemplate,
  },
};

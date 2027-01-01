import { demoClients, demoInvoices, demoTasks, type DemoClient, type DemoInvoice, type DemoTask } from "@/data/demo";

export interface ClientRepository {
  list(): Promise<DemoClient[]>;
  findById(id: string): Promise<DemoClient | undefined>;
}

export interface InvoiceRepository {
  list(): Promise<DemoInvoice[]>;
  findById(id: string): Promise<DemoInvoice | undefined>;
}

export interface TaskRepository {
  list(): Promise<DemoTask[]>;
}

export const demoRepositories: {
  clients: ClientRepository;
  invoices: InvoiceRepository;
  tasks: TaskRepository;
} = {
  clients: {
    async list() { return demoClients; },
    async findById(id) { return demoClients.find((client) => client.id === id); }
  },
  invoices: {
    async list() { return demoInvoices; },
    async findById(id) { return demoInvoices.find((invoice) => invoice.id === id); }
  },
  tasks: {
    async list() { return demoTasks; }
  }
};

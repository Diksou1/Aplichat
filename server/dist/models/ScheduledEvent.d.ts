export interface ScheduledEventData {
    id: string;
    user_id?: string;
    status: 'pending' | 'sent' | 'failed';
    schedule: any;
    content: any;
    created_at?: Date;
}
export declare class ScheduledEventModel {
    static create(data: ScheduledEventData): Promise<ScheduledEventData>;
    static findAll(): Promise<ScheduledEventData[]>;
    static findPending(): Promise<ScheduledEventData[]>;
    static update(id: string, data: {
        status?: string;
        schedule?: any;
    }): Promise<void>;
    static updateStatus(id: string, status: string): Promise<void>;
    static deleteById(id: string): Promise<void>;
    static deleteAll(): Promise<void>;
}
//# sourceMappingURL=ScheduledEvent.d.ts.map
export interface Channel {
    id: string;
    company_id: string;
    type: string;
    external_id: string;
    access_token: string | null;
    name: string | null;
    status: string;
    settings: any;
    created_at: Date;
    updated_at: Date;
}
export declare class ChannelModel {
    static findByExternalId(externalId: string, type?: string): Promise<Channel | null>;
    static findByCompanyId(companyId: string): Promise<Channel[]>;
    static findOneByExternalId(externalId: string, type?: string): Promise<Channel | null>;
    static findOneByCompany(companyId: string, type?: string): Promise<Channel | null>;
    static findOne(id: string): Promise<Channel | null>;
    static updateExternalId(id: string, externalId: string): Promise<void>;
    static create(data: Partial<Channel>): Promise<Channel>;
    static deleteByCompanyAndType(companyId: string, type: string): Promise<boolean>;
}
//# sourceMappingURL=Channel.d.ts.map
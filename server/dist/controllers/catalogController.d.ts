import { Request, Response } from 'express';
export declare const getCatalog: (req: Request, res: Response) => Promise<void>;
export declare const createProduct: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateProduct: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteProduct: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getCatalogBrand: (req: Request, res: Response) => Promise<void>;
export declare const saveCatalogBrand: (req: Request, res: Response) => Promise<void>;
export declare const getCatalogStyle: (req: Request, res: Response) => Promise<void>;
export declare const saveCatalogStyle: (req: Request, res: Response) => Promise<void>;
/** Sube imagen o video corto del catálogo a Google Cloud Storage (Firebase/GCS) */
export declare const uploadCatalogImage: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
/** Elimina imagen del almacenamiento (GCS) o legacy ImgBB */
export declare const deleteCatalogImage: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
/** Canales activos para enviar pedido desde el menú público (sin secretos). */
export declare const getPublicOrderChannelsHandler: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
/** Catálogo público (sin login) — para página en hosting */
export declare const getPublicCatalog: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getCatalogPublishStatus: (req: Request, res: Response) => Promise<void>;
export declare const publishCatalog: (req: Request, res: Response) => Promise<void>;
export declare const syncCatalog: (req: Request, res: Response) => Promise<void>;
export declare const getCatalogPopups: (req: Request, res: Response) => Promise<void>;
export declare const saveCatalogPopups: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getPublicCatalogPopups: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
//# sourceMappingURL=catalogController.d.ts.map
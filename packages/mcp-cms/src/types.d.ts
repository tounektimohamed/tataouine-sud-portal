declare module 'pdf-parse' {
  export default function pdfParse(dataBuffer: Buffer): Promise<{
    numpages: number;
    text: string;
    info: any;
  }>;
}

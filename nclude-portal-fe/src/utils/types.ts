export interface IBook {
    _id : string;
    title: string;
    author: string;
    language:string;
    topics: string[];
    ISBN?: string;
    category: string;
    publicationDate?: Date;
    formats: IFormat[];
    downloads?: number;
    rating?: number;
  }
  
export interface IFormat {
formatType: string;
url: string;
fileSize: number;
}

export interface IUser{
    _id:string,
    phoneNumber: string;
    userName: string;
    isOrg: boolean;
    orgId?: string;
    role?: string;
    email?: string;
    resume?: string;
    profileInfo?: string;
    social?: string[];
}
export interface IAccount{
  _id:string,
  userId: string;
  employmentStatus?: string;
  jobSearchStatus?: string;
  disability?: string;
  preferredIndustry?: string;
  preferredRole?: string;
}

export interface ISavedBook{
    bookName :string;
    bookFormat : "pdf" | "docx" | "html" | "epub" | "mp3" | "brf";
    bookUrl : string
}

export interface DocData {
    outputFormat: string;
    file: File | null;
    tag: string;
    fileName: string;
}

export interface mediaData {
    file: File | null;
    tag: string;
    fileName: string;
  }

export interface ErrorObj {
    system?: string;
    password?: string,
    email?: string,
    phone?: string,
    confirmPassword?: string,
  }
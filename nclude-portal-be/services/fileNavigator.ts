import * as path from 'path';

interface FileInfo {
  page: number;
  part: number;
  filePath: string;
}

export class FileNavigator {
  private files: FileInfo[];
  private currentIndex: number;

  constructor(files: string[], currentIndex:number = 0) {
    this.files = this.parseAndSortFiles(files);
    this.currentIndex = currentIndex;
  }

  private parseAndSortFiles(files: string[]): FileInfo[] {
    const parsedFiles = files.map(file => {
      const fileName = path.basename(file, '.mp3');
      const parts = fileName.split('_');
      const pageIndex = parts.findIndex(part => part.startsWith('page'));
      const page = parseInt(parts[pageIndex + 1], 10);
      const part = parts.length > pageIndex + 2 ? parseInt(parts[pageIndex + 3], 10) : 0;

      return { page, part, filePath: file };
    });

    return parsedFiles.sort((a, b) => {
      if (a.page === b.page) {
        return a.part - b.part;
      }
      return a.page - b.page;
    });
  }

  public playCurrent() {
    console.log(`Playing: ${this.files[this.currentIndex].filePath}`);
    return `${this.files[this.currentIndex].filePath}`
  }

  public playNext() {
    if (this.currentIndex < this.files.length - 1) {
      this.currentIndex++;
      return this.playCurrent();
    } else {
      console.log('This is the last file.');
      throw new Error('This is the last file.')
    }
  }

  public playPrevious() {
    if (this.currentIndex > 0) {
      this.currentIndex--;
      return this.playCurrent();
    } else {
      console.log('This is the first file.');
      throw new Error('This is the first file.');
    }
  }

  public playFileByNumber(page: number, part: number = 0) {
    const index = this.files.findIndex(file => file.page === page && file.part === part);

    if (index !== -1) {
      this.currentIndex = index;
      this.playCurrent();
    } else {
      console.log(`File with page ${page} and part ${part} not found.`);
    }
  }
}



export function createFileNavigator(files: string[],currentIndex:number): FileNavigator {
  return new FileNavigator(files,currentIndex);
}



// const files1 = [
//   "nikhil/I_STEM/finalTelanganaBooks/Telugu/convertedFile/mp3/Class_10_Biology_TM/page_229.mp3",
//   "nikhil/I_STEM/finalTelanganaBooks/Telugu/convertedFile/mp3/Class_10_Biology_TM/page_23.mp3",
//   // Add more file paths...
// ];

// const files2 = [
//   "nikhil/I_STEM/finalTelanganaBooks/Telugu/convertedFile/mp3/CLASS 10 EVS TELUGU/page_1_part_1.mp3",
//   "nikhil/I_STEM/finalTelanganaBooks/Telugu/convertedFile/mp3/CLASS 10 EVS TELUGU/page_2_part_1.mp3",
//   // Add more file paths...
// ];

// // Example usage:
// const fileNavigator1 = createFileNavigator(files1,0);
// fileNavigator1.playCurrent();   // Play the first file
// fileNavigator1.playNext();      // Play the next file
// fileNavigator1.playPrevious();  // Play the previous file
// fileNavigator1.playFileByNumber(229);  // Play specific file by page number

// const fileNavigator2 = createFileNavigator(files2,0);
// fileNavigator2.playCurrent();   // Play the first file
// fileNavigator2.playNext();      // Play the next file
// fileNavigator2.playPrevious();  // Play the previous file
// fileNavigator2.playFileByNumber(2, 1);  // Play specific file by page and part number

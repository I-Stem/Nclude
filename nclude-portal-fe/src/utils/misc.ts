import { Bounce, toast } from "react-toastify";

export function notify(event: any,handleToastClose: any): void {
    event?.preventDefault()
    // toast('wow so easy');
    toast.success("File Uploaded!", {
      position: "top-right",
      autoClose: 8000,
      hideProgressBar: false,
      closeOnClick: false,
      pauseOnHover: false,
      draggable: false,
      progress: undefined,
      theme: "light",
      transition: Bounce,
      role: "alert",
      onClose: handleToastClose
    });
    
  }


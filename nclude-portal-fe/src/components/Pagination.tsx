import React from 'react';



const Pagination = ({
  pageNumber = 1,
  totalPages ,
  onPageChange 
} : any) => {
  const pageNumbers = [];
  for (let i = 1; i <= totalPages; i++) {
    pageNumbers.push(i);
  }

  const handlePageChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedPage = parseInt(event.target.value, 10);
    onPageChange(selectedPage);
  
    // Perform any action on page change, like fetching data for the selected page.
    console.log(`Navigated to page: ${selectedPage}`);
  };

  return (
    <div className='flex justify-end items-center' style={{marginRight:"1rem"}}>
      <label htmlFor="pagination-dropdown" className='sr-only'>Select a page:</label>
      <p className='my-0' style={{fontSize:'1.2rem',marginRight:"0.5rem"}}>Page</p>
      <select
        id="pagination-dropdown"
        value={pageNumber}
        onChange={handlePageChange}
        aria-label="Select a page"
        title="Select a page"
        style={{
          padding: "0.5rem 1rem",
          borderRadius: "4px",
          border: "2px solid #ddd",
          fontSize: "1.2rem",
        }}
      >
        {Array.from({ length: totalPages }, (_, index) => (
          <option key={index + 1} value={index + 1}>
            {index + 1}
          </option>
        ))}
      </select>
      <p className='my-0' style={{fontSize:'1.2rem',marginLeft: "0.5rem"}}>of {totalPages}</p>
      {/* <button 
        className='bg-[#DBDBDB] rounded mt-1 mx-1' 
        onClick={() => onPageChange(pageNumber - 1)}
        disabled={pageNumber === 1}
        aria-label='Previous'>
        <svg height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><path d="M20 1 L24 5 L14 16 L24 27 L20 31 L6 16 z"/></svg>
      </button>
      {pageNumbers.map(num => (
        <button
          key={num}
          className={`text-xl mx-2 ${pageNumber === num ? 'font-bold' : ''}`}
          onClick={() => onPageChange(num)}
          aria-label={'page'+ num}
        >
          {num}
        </button>
      ))}
      <button 
        className='bg-[#DBDBDB] rounded mt-1 mx-1'
        onClick={() => onPageChange(pageNumber + 1)}
        disabled={pageNumber === totalPages}
        aria-label='Next'>
        <svg height="32" viewBox="0 0 32 32" width="32" xmlns="http://www.w3.org/2000/svg"><path d="M12 1 L26 16 L12 31 L8 27 L18 16 L8 5 z"/></svg>
      </button> */}
    </div>
  );
};

export default Pagination;

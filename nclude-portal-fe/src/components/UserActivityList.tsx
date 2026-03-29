import React, { useState } from "react";
import Pagination from "./Pagination";

const UserActivityList = (props: any) => {
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);

  const onPageChange = (newPage: any) => {
    if (newPage < 1 || newPage > totalPages) return; // Prevent going out of bounds
    setPage(newPage);
  };
  //     let docList:any[] = [{
  //      name : "Linked Premium",
  //      tag: "t1",
  //      status: "Completed",
  //      src: "not found",
  //      convert: "some link",
  //      actions: "popy",
  //      uploadDate: "Jun 7, 2024, 7:47:02 PM"
  //     },
  //     {
  //         name : "Linked Premiefsefasdadaswdafaefeafesf",
  //         tag: "",
  //         status: "Completed",
  //         src: "not found",
  //         convert: "some link",
  //         actions: "ffb",
  //         uploadDate: "Jun 7, 2024, 7:47:02 PM"
  //        }
  // ];
  let userList: any[] = props.docList;

  const formatDate = (dateString: any) => {
    const date = new Date(dateString);
    const formattedDate = date.toLocaleString("en-US", {
      day: "2-digit", // Numeric, 2-digit day
      month: "short", // Short month name
      hour: "2-digit", // 2-digit hour
      minute: "2-digit", // 2-digit minutes
      hour12: true, // Use 12-hour time format
    });
    return formattedDate;
  };

  return (
    <div className="d-flex flex-wrap w-[100%]">
      <div className="list-container w-[100%] d-flex flex-wrap justify-content-center">
        {userList.map((user,index) => {
          return (
              <div className="user-list-item w-[100%] py-6 px-6" key={index}>
                <div className="user-phone d-flex ">
                  <p className="display-title px-3">Phone:</p>
                  <p>{user.phone}</p>
                </div>
                <div>
                    <p className="display-title">Books Played</p>
                    <ul style={{ listStyleType: 'disc', paddingLeft: '20px' }} className="px-12 mx-6">
                        {
                            user.books.map((book:any,index:any)=> {
                                return (
                                    <li key={index}>
                                        {book}
                                    </li>
                                )
                            })
                        }
                    </ul>
                </div>
              </div>
          );
        })}
      </div>
      <div className="pagination-container">
        {/* <div className="pagination">
       
        <a >previous</a>
        <a  className="middle" aria-current="page">1</a>
        <a>next</a>
    </div> */}
        <Pagination
          pageNumber={page}
          totalPages={totalPages}
          onPageChange={onPageChange}
        />
      </div>
    </div>
  );
};

export default UserActivityList;

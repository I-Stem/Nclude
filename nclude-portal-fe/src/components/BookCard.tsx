/* eslint-disable jsx-a11y/anchor-is-valid */
import React, { useState, useEffect } from "react";
import { IBook } from "../utils/types";
import {
  makeAuthenticatedGet,
  makeAuthenticatedPost,
} from "../utils/fetchUtils";
import {
  ADD_BOOK_FROMAT,
  ADD_BOOK_REVIEW,
  GET_ALL_COMMENTS,
  GET_USER_REVIEW,
  SAVE_BOOK_IN_SELF,
} from "../utils/constants";
import StarRatingWithComment from "./StarRatingWithComment";
import boschLogo from "./../assets/bosch.png";
import verticalDots from "../assets/vertical-dots.svg";
import AccessibilityHelperModal from "./accessibilityHelper";
import BookDownloadModal from "./bookDownloadModal";
import BookReviewModal from "./bookReviewModal";

interface BookCardProps {
  book: IBook;
}

interface UserReview {
  rating: number;
  comment?: string;
}

const BookCard: React.FC<BookCardProps> = ({ book }) => {
  const [bookDetails, setBookDetails] = useState<IBook>(book);
  const [showInfo, SetShowInfo] = useState(false);
  const [selectedFormat, setSelectedFormat] = useState("");
  const [message, setMessage] = useState("");
  const [userReview, setUserReview] = useState<UserReview | null>(null);
  const [allComments, setAllComments] = useState([]);
  const [downloadShow, setDownloadShow] = useState(false);
  const [reviewShow, setReviewShow] = useState(false);

  const handleDownloadClose = () => setDownloadShow(false);
  const handleDownloadShow = () => setDownloadShow(true);

  const handleReviewClose = () => setReviewShow(false);
  const handleReviewShow = () => setReviewShow(true);


  useEffect(() => {
    // Fetch whether the user has already reviewed this book
    console.log(bookDetails._id);
    console.log("book details",bookDetails);
    async function fetchUserReview() {
      try {
        const response = await makeAuthenticatedGet(
          `${GET_USER_REVIEW}/${bookDetails._id}`
        );
        console.log("user review : ", response);
        if (response.success == true) {
          setUserReview(response.review);
        }
      } catch (error) {
        console.error("Error fetching user review", error);
      }
    }

    async function fetchComments() {
      try {
        const response = await makeAuthenticatedGet(
          `${GET_ALL_COMMENTS}/${bookDetails._id}`
        );
        console.log("comments: ", response);
        if (response.success == true) {
          setAllComments(response.comments);
        }
      } catch (error) {
        console.error("Error fetching user review", error);
      }
    }

    fetchUserReview();
    fetchComments();
  }, [bookDetails]);

  const handleMoreDetailsBtn = () => {
    SetShowInfo((prev) => !prev);
  };

  const handleDownloadBtn = async () => {
    setMessage("Please Wait while we fetch this format of the book...");
    const format = bookDetails.formats.find(
      (f) => f.formatType.toLowerCase() === selectedFormat.toLowerCase()
    );

    if (format && format.url) {
      window.open(format.url, "_blank");
      // console.log("Downloading book in this format...");
      handleBookSave(selectedFormat, format.url);
    } else if (selectedFormat) {
      const body = {
        bookId: bookDetails._id,
        formatType: selectedFormat,
      };

      try {
        const response = await makeAuthenticatedPost(
          ADD_BOOK_FROMAT,
          JSON.stringify(body)
        );
        if (response.success) {
          setBookDetails((prevDetails) => ({
            ...prevDetails,
            formats: [...prevDetails.formats, response.newFormat],
          }));
          // console.log(response);
          window.open(response.newFormat.url, "_blank");
          handleBookSave(response.newFormat.formatType, response.newFormat.url);
        } else {
          setMessage(response.message);
        }
      } catch (error: any) {
        if (error.response && error.response.data) {
          // console.log(error.response.data.message)
          setMessage(error.response.data.message);
        }
        // console.log(error);
      }
    } else {
      alert("Please select a format.");
    }
  };

  const handleBookSave = async (selectedFormat: string, formatUrl: string) => {
    try {
      const body = {
        bookId: bookDetails._id,
        formatType: selectedFormat,
        formatLink: formatUrl,
      };
      const response = await makeAuthenticatedPost(
        SAVE_BOOK_IN_SELF,
        JSON.stringify(body)
      );
      setMessage(response.message);
      // console.log(response);
    } catch (error: any) {
      if (error.response && error.response.data) {
        // console.log(error.response.data.message)
        setMessage(error.response.data.message);
      }
      // console.log(error);
    }
  };

  const submitReview = async (bookId: any, rating: any, comment: any) => {
    const reviewData = {
      bookId,
      rating,
      comment,
    };

    try {
      const response = await makeAuthenticatedPost(
        ADD_BOOK_REVIEW,
        JSON.stringify(reviewData)
      );
      if (response.success) {
        console.log(response);
      } else {
        console.log("error : ", response);
      }
    } catch (error) {
      console.error("Failed to submit review", error);
      // Handle error (e.g., show error message)
    }
  };

  return (
    <div className="border-2 border-white flex md:w-[80%] px-6 lg:px-6 p-6 rounded booklist-book">
      <div className="flex flex-row">
        <div style={{ width: "100%" }}>
          <h3 className="font-bold text-base">{bookDetails.title}</h3>
          <p>{bookDetails.author ? `Author : ${bookDetails.author}` : ``}</p>
          <p style={{ color: "#787486" }}>
            {bookDetails.language ? `Language : ${bookDetails.language}` : ``}
          </p>
        </div>
        <div className="d-flex justify-end dropdownn">
          <button
            className="mt-1 options-btn dropdown-toggle"
            data-bs-toggle="dropdown"
            onClick={handleMoreDetailsBtn}
          >
            {
              // showInfo ? 'Less Details' : "More Details and Download"
              <img src={verticalDots} alt="options" />
            }
          </button>
          <ul className="dropdown-menu">
            {/* <button type="button" className="btn-close dropdown-close" aria-label="Close"></button> */}
            <li>
              <a className="dropdown-item" href="/">
                Read it Online
              </a>
            </li>
            <li>
              <a
                role="button"
                className="dropdown-item"
                onClick={() => handleReviewShow()}
              >
                Review
              </a>
            </li>
            <BookReviewModal
              show={reviewShow}
              handleClose={handleReviewClose}
              book={book}
              submitReview={submitReview}
            />
            <li>
              <a
                role="button"
                className="dropdown-item"
                onClick={() => handleDownloadShow()}
              >
                Download
              </a>
            </li>
            <BookDownloadModal
              show={downloadShow}
              handleClose={handleDownloadClose}
              selectedFormat={selectedFormat}
              setSelectedFormat={setSelectedFormat}
              handleDownloadBtn={handleDownloadBtn}
            />
          </ul>
        </div>
      </div>
      {showInfo && false && (
        <div className="pt-6 ">
          <div></div>
          <div className="text-black flex flex-row mt-4">
            <select
              className="w-[12.5rem]"
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
            >
              <option value="">Select Format</option>
              {/* <option value="pdf">pdf</option> */}
              <option value="docx">docx</option>
              <option value="html">html</option>
              <option value="epub">epub</option>
              <option value="mp3">mp3</option>
              {/* <option value="brf">brf</option> */}
            </select>
            <button
              className={`w-[12.5rem] h-[2.5rem] rounded mx-4 ${
                selectedFormat === "" ? "bg-gray-400" : "bg-[#A643FE]"
              }`}
              disabled={selectedFormat === ""}
              onClick={handleDownloadBtn}
            >
              Download
            </button>
          </div>

          <div>
            <p className="text-red">{message}</p>
          </div>

          <div>
            {userReview ? (
              <div className="my-4">
                {/* ****(Not showing comments and reviews) */}
                {/* Display the user's review */}
                {/* <p className='font-semibold'>Your Rating: {userReview.rating} / 5</p>
              {
                userReview.comment !== "" &&
                <p className='mt-2 w-[50%]'>Your Comment: {userReview.comment}</p>
              } */}
              </div>
            ) : (
              <StarRatingWithComment
                bookId={book._id}
                submitReview={submitReview}
              />
            )}
          </div>

          {/* all comments ****(Not showing comments and reviews) */}
          {/* {
              allComments.length > 0 && 
              <div className='my-6'>
                <p className='text-white text-xl font-bold'>All comments</p>
                {
                  allComments.map((comment: any)=>(
                    <div key={comment._id} className='border-b border-gray-300 my-8 pb-4'>
                      <p className='font-semibold'>Rating : {comment.rating} / 5</p>
                      <p className='mt-2 w-[50%]'>{comment.comment}</p>
                    </div>
                  ))
                }
              </div>
            } */}

          {/* Bosch logo  */}
          <div className="my-8">
            <img src={boschLogo} alt="bosch" className="w-[6.25rem]" />
            <p className="font-semibold my-4">
              Accessibility conversion supported by bosch
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookCard;

import React, { useState, useEffect } from "react";
import BookPlayer from "../../components/BookPlayer/BookPlayer";
import axios from "axios";
import "bootstrap/dist/css/bootstrap.min.css";
import Header from "../Header";
import SideBar from "../Sidebar";
import useWindowWidth from "../../utils/windowWidth";
import BookShelf from "../../pages/BookShelf/BookShelf";
import { useSecrets } from "../contexts/secret";
import { REACT_APP_SHRAVAN_BASE_URL } from "../../utils/constants";

function CategorySelector() {

  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [shelf, setShelf] = useState(false);
  const booksPerPage = 9;

  // Fetch categories on component mount
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await axios.get(
          `${REACT_APP_SHRAVAN_BASE_URL}/categories/English`,
          {
            headers: {
              "Content-Type": "application/json",
            },
          }
        );
        const data = response.data;
        setCategories(data);
      } catch (err) {
        setError(err.message);
      }
    };

    fetchCategories();
  }, []);

  const handleCategoryChange = async (event) => {
    const category = event.target.value;
    setSelectedCategory(category);
    setCurrentIndex(0); // Reset index on category change

    if (category) {
      setLoading(true);
      setError(null);

      try {
        const response = await axios.get(
          `${REACT_APP_SHRAVAN_BASE_URL}/booksByCategoryAndLang?category=${category}&language=English`
        );
        const data = await response.data;
        setBooks(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else {
      setBooks([]); // Clear books if no category is selected
    }
  };

  // Pagination Logic
  const indexOfLastBook = currentPage * booksPerPage;
  const indexOfFirstBook = indexOfLastBook - booksPerPage;
  const currentBooks = books.slice(indexOfFirstBook, indexOfLastBook);
  const totalPages = Math.ceil(books.length / booksPerPage);

  //window size
  const windowWidth = useWindowWidth();
  const isMobile = windowWidth < 769;

  return (
    <div className="">
      {!isMobile && <Header activePage="lib" curr={0} setShelf={setShelf} />}
      <div className="page-container">
        <SideBar activePage="Library" />
        <div className="doc-container" role="main" tabIndex={-1}>
          {shelf && <BookShelf />}
          {!shelf && (
            <div style={{ padding: "20px", textAlign: "center" }}>
              <h1 className="text-center">
                Welcome to Shravan Audiobooks Library
              </h1>

              <div className="d-flex justify-content-center align-items-center">
                <h2 className="me-3">Choose one category</h2>
                <select
                  value={selectedCategory}
                  onChange={handleCategoryChange}
                >
                  <option value="">--Select a Category--</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
              {loading && <p>Loading books...</p>}
              {error && <p style={{ color: "red" }}>Error: {error}</p>}

              {currentBooks.length === 0 ? (
                <p>No books available for this category.</p>
              ) : (
                <div className="container mt-5">
                  {currentBooks.map((book) => (
                    <BookPlayer key={book._id} book={book} />
                  ))}
                  {/* Pagination Controls */}
                  <div>
                    <button
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    <span>
                      {" "}
                      Page {currentPage} of {totalPages}{" "}
                    </span>
                    <button
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default CategorySelector;

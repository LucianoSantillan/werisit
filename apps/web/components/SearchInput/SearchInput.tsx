import SearchIcon from '@mui/icons-material/Search';
import { Box } from '@mui/material';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import React from 'react';

interface SearchInputProps {
  searchText: string;
  handleTextChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  searchBtnDisabled: boolean;
  onSearchClick: () => void;
}

const SearchInput: React.FC<SearchInputProps> = ({ searchText, handleTextChange, searchBtnDisabled, onSearchClick }) => {
  return (
    <Box data-testid="SearchInput" sx={{ display: "flex", width: "100%" }}>
      <TextField
        variant="outlined"
        value={searchText}
        onChange={handleTextChange}
        autoComplete='off'
        sx={{ ".MuiInputBase-root": { borderRadius: "4px 0px 0px 4px", margin: 0 }, ".MuiOutlinedInput-notchedOutline": { borderRight: 0 }, flex: 1 }}
      />
      <Button
        sx={{
          borderRadius: "0px 4px 4px 0px",
          borderStyle: "solid",
          borderWidth: "1px",
          borderColor: "rgba(0, 0, 0, 0.23)",
          boxShadow: "none",
          backgroundColor: !searchBtnDisabled ? "primary" : "grey.900",
        }}
        variant="contained"
        onClick={onSearchClick}
        disabled={searchBtnDisabled}
      >
        <SearchIcon />
      </Button>
    </Box>
  );
};

export default SearchInput;
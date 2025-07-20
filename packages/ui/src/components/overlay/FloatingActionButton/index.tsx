import Fab from '@mui/material/Fab';
import React from 'react';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import ShareIcon from '@mui/icons-material/Share';
import FavoriteIcon from '@mui/icons-material/Favorite';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import RefreshIcon from '@mui/icons-material/Refresh';

export type FloatingActionButtonIcon = 
  | 'add'
  | 'edit'
  | 'delete'
  | 'share'
  | 'favorite'
  | 'search'
  | 'filter'
  | 'refresh';

export interface FloatingActionButtonPosition {
  bottom?: number;
  top?: number;
  left?: number;
  right?: number;
}

interface FloatingActionButtonProps {
  onClick: () => void;
  icon?: FloatingActionButtonIcon;
  position?: FloatingActionButtonPosition;
  color?: 'default' | 'inherit' | 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
  size?: 'small' | 'medium' | 'large';
  'data-testid'?: string;
}

const defaultPosition: FloatingActionButtonPosition = {
  bottom: 16,
  right: 16,
};

const iconMap: Record<FloatingActionButtonIcon, React.ReactNode> = {
  add: <AddIcon />,
  edit: <EditIcon />,
  delete: <DeleteIcon />,
  share: <ShareIcon />,
  favorite: <FavoriteIcon />,
  search: <SearchIcon />,
  filter: <FilterListIcon />,
  refresh: <RefreshIcon />,
};

const FloatingActionButton: React.FC<FloatingActionButtonProps> = ({
  onClick,
  icon = 'add',
  position = defaultPosition,
  color = 'primary',
  size = 'large',
  'data-testid': testId = 'FloatingActionButton',
}) => {
  const positionStyles = {
    position: 'fixed' as const,
    ...position,
  };

  const selectedIcon = iconMap[icon];

  return (
    <Fab
      data-testid={testId}
      color={color}
      size={size}
      aria-label="floating action"
      sx={positionStyles}
      onClick={onClick}
    >
      {selectedIcon}
    </Fab>
  );
};

export default FloatingActionButton;

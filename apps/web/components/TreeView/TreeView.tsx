import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import KeyboardArrowRightIcon from '@mui/icons-material/KeyboardArrowRight';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { Button, MenuItem } from '@mui/material';
import Collapse from '@mui/material/Collapse';
import Menu from '@mui/material/Menu';
import { styled } from '@mui/material/styles';
import { TransitionProps } from '@mui/material/transitions';
import { TreeItem, TreeItemProps, treeItemClasses } from '@mui/x-tree-view/TreeItem';
import { TreeView } from '@mui/x-tree-view/TreeView';
import { useSpring, animated } from '@react-spring/web';
import { useRouter } from 'next/router';
import * as React from 'react';

import { TEXT_ONE, TREE_VIEW_LINE } from '@/apps/web/constants/colors';
import { useQuery } from '@/apps/web/hooks/useQuery';
import { deleteSpaceApiHandler, DeleteSpaceApiHandlerParams } from '@/apps/web/routeHandlers/deleteSpace';
import { useSidebar } from '@/contexts/sidebarContext';
import { useSpaceMenu } from '@/contexts/spaceMenuContext';
import { Space } from '@/domainOLD/box';

import { routes } from '../../../../routes';
import CreateSpace from '../CreateSpace/CreateSpace';
import { DeleteSpace } from '../DeleteSpace/DeleteSpace';
import NewServerModal from '../NewServerModal/NewServerModal';

import styles from './TreeView.module.css';





export const SPACE_MENU_BTN_TEST_ID = "space-menu-btn";

function TransitionComponent(props: TransitionProps) {
    const style = useSpring({
        to: {
            opacity: props.in ? 1 : 0,
        },
    });

    return (
        <animated.div style={style}>
            <Collapse {...props} />
        </animated.div>
    );
}

const CustomTreeItem = React.forwardRef(
    (props: TreeItemProps, ref: React.Ref<HTMLLIElement>) => (
        <TreeItem {...props} TransitionComponent={TransitionComponent} ref={ref} />
    ),
);
// Set the displayName property
CustomTreeItem.displayName = 'CustomTreeItem';

const StyledTreeItem = styled(CustomTreeItem)(() => {
    const algo = {
        color: TEXT_ONE,
        [`& .${treeItemClasses.iconContainer}`]: {
            '& .close': {
                opacity: 0.3,
            },
        },
        [`& .${treeItemClasses.group}`]: {

            marginLeft: 9,
            paddingLeft: 13,
            borderLeft: `1px solid ${TREE_VIEW_LINE}`,
        },

        [`& .${treeItemClasses.content}.${treeItemClasses.focused}`]: {
            backgroundColor: "unset",
            '&:hover': {
                backgroundColor: "rgba(0, 0, 0, 0.04)"
            },
        },
        [`& .${treeItemClasses.content}`]: {
            padding: "5px 2px",
            borderRadius: 5,
            '&:hover': {
            },
        },
    }

    return algo;
}
);

const Tree: React.FC<{ boxes: Space[], onBoxClick: (boxId: string) => void }> = ({ boxes, onBoxClick }) => {
    const [isHoveredNodeId, setIsHoveredNodeId] = React.useState<string>("");
    const { anchorEl, setAnchorEl, setMenuSpaceId } = useSpaceMenu();
    const { allItemsId } = useSidebar();
    const handleClick = (event: React.MouseEvent<HTMLButtonElement>, spaceId: number) => {
        event.stopPropagation();
        setAnchorEl(event.currentTarget);
        setMenuSpaceId(spaceId);
    };
    const open = Boolean(anchorEl);

    return (
        <>
            {
                boxes.map((box, index) => {
                    const boxId = `${box.id}`;
                    const nodeId = box.id;
                    const isAllItemsOption = box.id === allItemsId;
                    const invisibleCollapseIcon = <div />;
                    const handleBoxClick = (e: React.MouseEvent<HTMLDivElement, MouseEvent>, boxId: string) => {
                        e.stopPropagation();
                        onBoxClick(boxId);
                    }
                    return (
                        <StyledTreeItem
                            key={nodeId}
                            icon={index === 0 && invisibleCollapseIcon}
                            nodeId={boxId}
                            ContentProps={{
                                onMouseEnter: () => setIsHoveredNodeId(boxId),
                                onMouseLeave: () => setIsHoveredNodeId("")
                            }}
                            label={
                                <div className={styles.spaceMenuItem}>
                                    <div style={{ flex: 1 }} onClick={(e) => !isAllItemsOption && handleBoxClick(e, boxId)}>{box.name}</div>
                                    <Button
                                        id="basic-button"
                                        data-testid={SPACE_MENU_BTN_TEST_ID}
                                        aria-controls={open ? 'basic-menu' : undefined}
                                        aria-haspopup="true"
                                        aria-expanded={open ? 'true' : undefined}
                                        onClick={(e) => handleClick(e, nodeId)}
                                    >
                                        <MoreVertIcon />
                                    </Button>
                                </div >
                            }
                        >
                            {box.boxes && <Tree boxes={box.boxes} onBoxClick={onBoxClick} />}
                        </StyledTreeItem >
                    );
                })
            }
        </>
    )
};


const CustomizedTreeView: React.FC<{ boxes: Space[], onBoxClick: (boxId: string) => void }> = ({ boxes, onBoxClick }) => {
    const { expanded, setExpanded, allItemsId } = useSidebar();
    const { anchorEl, setAnchorEl, menuSpaceId, closeMenu } = useSpaceMenu();
    const recallBoxes = () => { return null}
    const router = useRouter();
    const { boxId } = router.query as { boxId: string };
    const [openCreateSpaceModal, setOpenCreateSpaceModal] = React.useState<boolean>(false);

    const {
        recall: deleteSpaceCall,
    } = useQuery<Space, DeleteSpaceApiHandlerParams>((params) => deleteSpaceApiHandler({
        id: params?.id ?? 0
    }), false)

    const [deleteSpaceModalIsOpen, setDeleteSpaceModalIsOpen] = React.useState<boolean>(false);

    const handleToggle = (_event: React.ChangeEvent<{}>, nodeIds: string[]) => {
        if (!nodeIds.includes(`${allItemsId}`)) return undefined;
        setExpanded(nodeIds.map(id => parseInt(id)));
    };

    const newBoxes: Space[] = [
        {
            name: "All Spaces",
            id: allItemsId,
            boxes: boxes,
            images: []
        }];

    const open = Boolean(anchorEl);

    const handleClose = () => {
        closeMenu()
    };


    const handleOpenDeleteSpace = () => {
        closeMenu()
        setDeleteSpaceModalIsOpen(true);
    }

    const onCloseDeleteSpaceModal = () => {
        setDeleteSpaceModalIsOpen(false);
    }

    const onDeleteSpace = async () => {
        await deleteSpaceCall({ id: menuSpaceId ?? 0 })
        recallBoxes();
        setDeleteSpaceModalIsOpen(false);
        //If the url indicates the same space that was deleted, redirect to the home page
        if (menuSpaceId === parseInt(boxId)) {
            router.push(routes.HOME);
        }
    }

    const onCloseCreateItemModal = () => {
        setOpenCreateSpaceModal(false);
    }

    const onCreateSpaceSuccessfully = () => {
        recallBoxes();
        setOpenCreateSpaceModal(false);
    }

    const handleOpenNewSpaceModal = () => {
        setOpenCreateSpaceModal(true);
        closeMenu()
    }

    const isAllItemsOption = menuSpaceId === allItemsId;

    return (
        <>
            <NewServerModal
                open={deleteSpaceModalIsOpen}
                handleClose={onCloseDeleteSpaceModal}>
                <DeleteSpace onClose={onCloseDeleteSpaceModal} onDelete={onDeleteSpace} />
            </NewServerModal>
            <TreeView
                aria-label="customized"
                onNodeToggle={handleToggle}
                defaultCollapseIcon={<KeyboardArrowDownIcon
                />}
                defaultExpandIcon={<KeyboardArrowRightIcon
                />}
                className={styles.treeView}
                expanded={expanded.map(id => `${id}`)}
                disableSelection>

                {openCreateSpaceModal &&
                    <NewServerModal
                        open={openCreateSpaceModal}
                        handleClose={onCloseCreateItemModal}
                    >
                        <CreateSpace onCreateSuccessfully={onCreateSpaceSuccessfully} onCreateFailure={() => {return undefined} } />
                    </NewServerModal>
                }

                <Menu
                    id="basic-menu"
                    anchorEl={anchorEl}
                    open={open}
                    onClose={handleClose}
                    MenuListProps={{
                        'aria-labelledby': 'basic-button',
                    }}

                >
                    {!isAllItemsOption && <MenuItem onClick={handleOpenDeleteSpace}>Delete</MenuItem>}
                    {isAllItemsOption && <MenuItem onClick={handleOpenNewSpaceModal}>Add a space</MenuItem>}
                </Menu>
                <Tree boxes={newBoxes} onBoxClick={onBoxClick} />
            </TreeView>
        </>
    );
}

export default CustomizedTreeView;

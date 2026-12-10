import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  FolderPlus,
  Upload,
  ChevronDown,
  Search,
  Download,
  AlertCircle,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { useDataStore } from '../../store/useDataStore';
import { useAuthStore } from '../../store/useAuthStore';
import { ROLES } from '../../types';
import { documentsApi } from './services/documentsApi';
import { getTimeGroup, TIME_GROUP_ORDER, formatFileSize, formatUpdatedAgo, splitFileName } from './utils/docsUtils';

// Modular Components
import PremiumFolderIcon from './components/icons/PremiumFolderIcon';
import FlatDocIcon from './components/icons/FlatDocIcon';
import DirectorySkeletonGrid from './components/skeletons/DirectorySkeletonGrid';
import DocsHeaderToolbar from './components/toolbar/DocsHeaderToolbar';
import FolderCard from './components/cards/FolderCard';
import FileCard from './components/cards/FileCard';
import FolderTableRow from './components/cards/FolderTableRow';
import FileTableRow from './components/cards/FileTableRow';
import SelectionActionBar from './components/cards/SelectionActionBar';
import MoveModal from './components/modals/MoveModal';
import DeleteConfirmModal from './components/modals/DeleteConfirmModal';
import RenameModal from './components/modals/RenameModal';
import CreateFolderModal from './components/modals/CreateFolderModal';
import OperationFeedbackModal from './components/modals/OperationFeedbackModal';
import DocumentPreviewOverlay from './components/preview/DocumentPreviewOverlay';

const GROUP_ADMIN_FOLDER_ID = '__group_admin_uploads__';
const isGroupAdminFolder = (id) =>
  id === GROUP_ADMIN_FOLDER_ID || (typeof id === 'string' && id.startsWith('__group_admin_'));

export default function Docs() {
  const { campusId: routeCampusId } = useParams();
  const [searchParams] = useSearchParams();
  const queryCampusId = searchParams.get('campusId') || searchParams.get('campus_id');
  const sessionCampusId = sessionStorage.getItem('activeCampusId');
  const sessionCampusName = sessionStorage.getItem('activeCampusName');
  const { campuses, fetchCampuses } = useDataStore();
  const { user, users, fetchUsers } = useAuthStore();
  const fileInputRef = useRef(null);
  const [previewError, setPreviewError] = useState(false);

  // Role permissions: Docs is accessible by Super Admin, Owner, and Group Admin
  const isSuperAdmin =
    user?.role === ROLES.SUPER_ADMIN ||
    user?.role === 'super_admin' ||
    user?.role === ROLES.SPECIAL_ADMIN ||
    user?.role === 'special_admin';
  const isOwner = user?.role === ROLES.OWNER || user?.role === 'owner';
  const isGroupAdmin = user?.role === ROLES.DIRECTOR || user?.role === 'director' || user?.role === ROLES.GROUP_ADMIN || user?.role === 'group_admin';
  const hasDocsAccess = isSuperAdmin || isOwner || isGroupAdmin;

  // Extract user's assigned campus IDs
  const userCampusIds = useMemo(() => {
    const rawCampuses = user?.assigned_campuses || user?.assignedCampuses || user?.campuses || [];
    const fromObjects = Array.isArray(rawCampuses)
      ? rawCampuses.map((c) => String(c?.campus_id || c?.id || c)).filter(Boolean)
      : [];
    return [
      ...new Set([
        ...(user?.campus_ids || []),
        ...(user?.campusIds || []),
        ...(user?.campusId ? [user.campusId] : []),
        ...(user?.campus_id ? [user.campus_id] : []),
        ...fromObjects,
      ].map(String).filter(Boolean)),
    ];
  }, [user]);

  const hasFullCampusAccess = isSuperAdmin || userCampusIds.includes('all');

  // Group Admin File Isolation & Role Permissions:
  // - Super Admin: Global access across all campuses
  // - Campus Owner: Full access to all documents/folders in their assigned campuses, including Group Admin uploads
  // - Group Admin: Strict isolation - see only folders & files they create or upload
  const isItemVisibleForUser = useCallback((item) => {
    if (!item) return false;

    // 1. Super Admin: full access across all campuses
    if (isSuperAdmin) return true;

    // 2. Campus boundary check for Owners and Group Admins
    if (!hasFullCampusAccess) {
      if (item.campusId && !userCampusIds.includes(String(item.campusId))) {
        return false;
      }
    }

    // 3. Campus Owner: see and manage ALL documents and folders belonging to their assigned campuses
    if (isOwner) return true;

    // 4. Group Admin: file isolation - should see ONLY the folders and files they create or upload
    if (isGroupAdmin) {
      const currentUserId = String(user?.id || user?._id || user?.user_id || '').trim();
      const currentUserEmail = (user?.email || '').trim().toLowerCase();
      const currentUserName = (user?.name || '').trim().toLowerCase();

      const rawCreator =
        item.createdBy ||
        item.created_by ||
        item.created_by_user_id ||
        item.created_by_id ||
        item.uploadedBy ||
        item.uploaded_by ||
        item.uploaded_by_user_id ||
        item.uploaded_by_id ||
        item.user_id ||
        item.userId ||
        item.creator_id ||
        item.owner_id;

      const creatorId = typeof rawCreator === 'object' && rawCreator !== null
        ? String(rawCreator.id || rawCreator._id || rawCreator.user_id || '').trim()
        : String(rawCreator || '').trim();

      const creatorEmail = typeof rawCreator === 'object' && rawCreator !== null
        ? String(rawCreator.email || rawCreator.user_email || '').trim().toLowerCase()
        : String(item.createdByEmail || item.created_by_email || item.uploaded_by_email || '').trim().toLowerCase();

      // If creator identifier or email is attached, only allow if it matches the current Group Admin
      if ((creatorId && creatorId !== 'undefined' && creatorId !== 'null') || creatorEmail) {
        const isSelf = (currentUserId && creatorId === currentUserId) ||
                       (currentUserEmail && (creatorId.toLowerCase() === currentUserEmail || creatorEmail === currentUserEmail));
        return Boolean(isSelf);
      }

      // Check if item was marked as created by another director / group admin
      const creatorRole = String(item.createdByRole || item.created_by_role || item.role || '').toLowerCase();
      if (creatorRole === 'director' || creatorRole === 'group_admin') {
        const creatorName = String(
          item.createdByName ||
          item.created_by_name ||
          item.uploadedByName ||
          item.uploaded_by_name ||
          ''
        ).trim().toLowerCase();
        if (creatorName && currentUserName && creatorName === currentUserName) {
          return true;
        }
        return false;
      }

      return true;
    }

    return true;
  }, [isSuperAdmin, isOwner, isGroupAdmin, hasFullCampusAccess, userCampusIds, user]);

  // Ensure campuses are fetched if not yet in store
  useEffect(() => {
    if (fetchCampuses && (!campuses || campuses.length === 0)) {
      fetchCampuses().catch(console.error);
    }
  }, [campuses, fetchCampuses]);

  // Campuses accessible to the current user
  const availableCampuses = useMemo(() => {
    if (hasFullCampusAccess) return campuses || [];
    const matched = (campuses || []).filter((c) =>
      userCampusIds.includes(String(c.id || c.campus_id))
    );
    if (matched.length > 0) return matched;
    // Fallback if campuses list is still loading, but user has assigned campuses:
    if (userCampusIds.length > 0) {
      return userCampusIds.map((cid) => {
        const storedName = sessionStorage.getItem('activeCampusName');
        const cName = (String(cid) === String(sessionCampusId) && storedName && !storedName.toLowerCase().includes('bellevue'))
          ? storedName
          : `Campus ${cid}`;
        return {
          id: cid,
          campus_id: cid,
          name: cName,
          campus_name: cName,
        };
      });
    }
    return [];
  }, [campuses, hasFullCampusAccess, userCampusIds, sessionCampusId]);

  // Determine authorized activeCampusId
  const candidateCampusId = routeCampusId || queryCampusId || sessionCampusId;
  const activeCampusId = useMemo(() => {
    if (candidateCampusId) {
      if (hasFullCampusAccess) return String(candidateCampusId);
      if (userCampusIds.includes(String(candidateCampusId))) return String(candidateCampusId);
    }
    if (hasFullCampusAccess) {
      return (
        user?.campusId ||
        user?.campus_id ||
        (campuses && campuses[0] ? String(campuses[0].id || campuses[0].campus_id) : '')
      );
    }
    return availableCampuses[0] ? String(availableCampuses[0].id || availableCampuses[0].campus_id) : '';
  }, [hasFullCampusAccess, candidateCampusId, user, campuses, userCampusIds, availableCampuses]);

  const activeCampus = useMemo(() => {
    return availableCampuses.find((c) => String(c.id || c.campus_id) === String(activeCampusId)) ||
      (campuses || []).find((c) => String(c.id || c.campus_id) === String(activeCampusId)) ||
      null;
  }, [availableCampuses, campuses, activeCampusId]);

  useEffect(() => {
    if (activeCampus) {
      const properName = activeCampus.campus_name || activeCampus.name;
      if (properName && sessionStorage.getItem('activeCampusName') !== properName) {
        sessionStorage.setItem('activeCampusName', properName);
        const s = properName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]+/g, '');
        sessionStorage.setItem('activeCampusNameSlug', s);
      }
    }
  }, [activeCampus]);

  const campusDisplayName =
    activeCampus?.campus_name ||
    activeCampus?.name ||
    ((sessionCampusName && !sessionCampusName.toLowerCase().includes('bellevue')) ? sessionCampusName : null) ||
    (activeCampusId ? `Campus ${activeCampusId}` : 'Campus');

  // Directory State
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [campusRootFolders, setCampusRootFolders] = useState([]);
  const [campusRootFiles, setCampusRootFiles] = useState([]);
  const [serverBreadcrumbs, setServerBreadcrumbs] = useState([]);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [activeAdminContext, setActiveAdminContext] = useState(null);
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(false);
  const [directoryError, setDirectoryError] = useState(null);
  const [folderNameMap, setFolderNameMap] = useState({});
  const [folderStatsMap, setFolderStatsMap] = useState({});
  const [collapsedGroups, setCollapsedGroups] = useState({});

  // Pre-load user accounts for Owner/Super Admin to accurately identify and group Group Admins
  useEffect(() => {
    if ((isOwner || isSuperAdmin) && typeof fetchUsers === 'function') {
      fetchUsers();
    }
  }, [isOwner, isSuperAdmin, fetchUsers]);

  // Single active selection (for click highlight)
  const [activeItemId, setActiveItemId] = useState(null);

  // Multi-Select State: { [id]: { id, type: 'file' | 'folder', name, size, url } }
  const [selectedItems, setSelectedItems] = useState({});
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  // View Mode: 'grid' | 'list'
  const [viewMode, setViewMode] = useState(() => {
    return localStorage.getItem('docs_view_mode') || 'grid';
  });

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem('docs_view_mode', mode);
  };

  // Sort State: { by: 'date' | 'name', order: 'asc' | 'desc' }
  const [sortBy, setSortBy] = useState(() => {
    return localStorage.getItem('docs_sort_by') || 'date';
  });
  const [sortOrder, setSortOrder] = useState(() => {
    return localStorage.getItem('docs_sort_order') || 'desc';
  });

  const handleSortChange = (field, order) => {
    setSortBy(field);
    setSortOrder(order);
    localStorage.setItem('docs_sort_by', field);
    localStorage.setItem('docs_sort_order', order);
  };

  // Three-Dot Menu dropdown state
  const [activeMenuId, setActiveMenuId] = useState(null);

  // Drag & Drop state
  const [dragOverFolderId, setDragOverFolderId] = useState(null);

  // Rename Modal state
  const [editingItem, setEditingItem] = useState(null); // { type: 'folder' | 'file', id, name }

  // Move To Modal state
  const [moveModalConfig, setMoveModalConfig] = useState({
    isOpen: false,
    items: [], // [{ id, type, name }]
  });
  const [moveModalTargetFolderId, setMoveModalTargetFolderId] = useState(null);
  const [moveModalFolders, setMoveModalFolders] = useState([]);
  const [isLoadingMoveFolders, setIsLoadingMoveFolders] = useState(false);
  const [moveModalBreadcrumbs, setMoveModalBreadcrumbs] = useState([]);
  const [isMovingItems, setIsMovingItems] = useState(false);

  // Load subfolders when Move Modal is opened or target directory browsed
  useEffect(() => {
    if (!moveModalConfig.isOpen) return;
    let isCurrent = true;

    (async () => {
      setIsLoadingMoveFolders(true);
      try {
        const data = await documentsApi.explore(moveModalTargetFolderId, isGroupAdmin ? null : activeCampusId);
        if (!isCurrent || !data) return;
        const raw = data.folders || data.subfolders || [];
        setMoveModalFolders(
          raw
            .map((f) => ({
              id: f.id || f.folder_id,
              name: f.name || f.folder_name,
              campusId: f.campus_id || f.campusId || activeCampusId,
              createdBy: f.created_by || f.created_by_user_id || f.created_by_id || f.user_id || f.creator_id || f.owner_id || f.uploaded_by || f.owner || f.uploader || null,
              createdByName: f.created_by_name || f.creator_name || f.user_name || null,
              createdByRole: f.created_by_role || f.creator_role || f.role || null,
              createdByEmail: f.created_by_email || f.creator_email || f.user_email || f.email || null,
            }))
            .filter(isItemVisibleForUser)
        );
      } catch (err) {
        console.error('Failed to load move folders:', err);
      } finally {
        if (isCurrent) setIsLoadingMoveFolders(false);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [moveModalConfig.isOpen, moveModalTargetFolderId, activeCampusId, isGroupAdmin, isItemVisibleForUser]);

  // Real animated operation feedback modal and tab-close protection state
  const [operationModalConfig, setOperationModalConfig] = useState({
    isOpen: false,
    type: 'upload', // 'upload' | 'move'
    status: 'progress', // 'progress' | 'success' | 'error'
    title: '',
    subtitle: '',
    currentFileName: '',
    targetFolderName: '',
    currentStep: 1,
    totalSteps: 1,
    percent: 0,
    errorMessage: '',
  });

  // Guard: Prevent closing tab or navigating away while an active upload or move is in progress
  useEffect(() => {
    if (!operationModalConfig.isOpen || operationModalConfig.status !== 'progress') return;

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = 'An upload or move operation is currently in progress. Changes may be lost if you leave now.';
      return e.returnValue;
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [operationModalConfig.isOpen, operationModalConfig.status]);

  // Delete Confirmation Modal with 3-Second Safety Cooldown
  const [deleteModalConfig, setDeleteModalConfig] = useState({
    isOpen: false,
    type: null, // 'file' | 'folder' | 'bulk'
    targetId: null,
    targetName: '',
    items: [], // [{ id, type, name }]
  });
  const [deleteCooldown, setDeleteCooldown] = useState(3);
  const [isDeleting, setIsDeleting] = useState(false);

  // 3-second cooldown countdown timer for Delete Confirmation Modal
  useEffect(() => {
    if (!deleteModalConfig.isOpen || deleteCooldown <= 0) return;

    const timer = setTimeout(() => {
      setDeleteCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [deleteModalConfig.isOpen, deleteCooldown]);

  // Bulk download in-progress state
  const [isBulkDownloading, setIsBulkDownloading] = useState(false);

  // Drive-Wide Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearchingDrive, setIsSearchingDrive] = useState(false);

  // Create folder modal
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [folderCreationError, setFolderCreationError] = useState(null);
  const [isSubmittingFolder, setIsSubmittingFolder] = useState(false);
  const [renameError, setRenameError] = useState(null);

  // Upload Progress
  const [uploadProgress, setUploadProgress] = useState(null);

  // CSV Preview Modal state
  const [csvPreviewData, setCsvPreviewData] = useState(null);
  const [isCsvPreviewLoading, setIsCsvPreviewLoading] = useState(false);

  // In-App Document Preview
  const [previewingFile, setPreviewingFile] = useState(null);
  const previewingFileRef = useRef(null);
  useEffect(() => {
    previewingFileRef.current = previewingFile;
  }, [previewingFile]);

  // Global click outside & Escape key listener
  useEffect(() => {
    const handleWindowClick = () => setActiveMenuId(null);
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (previewingFileRef.current) {
          setPreviewingFile(null);
          setCsvPreviewData(null);
          try {
            if (window.history.state?.levelUpDocPreview) {
              window.history.back();
            }
          } catch {
            // Ignore
          }
          return;
        }
        setActiveMenuId(null);
        setEditingItem(null);
        setMoveModalConfig({ isOpen: false, items: [] });
        setDeleteModalConfig({ isOpen: false, type: null, targetId: null, targetName: '', items: [] });
        setIsFolderModalOpen(false);
        setCsvPreviewData(null);
        setSelectedItems({});
        setIsSelectionMode(false);
        setFolderCreationError(null);
        setRenameError(null);
        setNewFolderName('');
      }
    };

    window.addEventListener('click', handleWindowClick);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('click', handleWindowClick);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Browser Back & Android Back navigation integration
  useEffect(() => {
    const handlePopState = () => {
      if (previewingFileRef.current) {
        setPreviewingFile(null);
        setCsvPreviewData(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Fetch Directory from GET /documents/explore?folder_id=...&campus_id=...
  const fetchDirectory = useCallback(async (folderId = null) => {
    if (isGroupAdminFolder(folderId)) {
      setIsLoadingDirectory(false);
      return;
    }
    setIsLoadingDirectory(true);
    setDirectoryError(null);
    try {
      const exploreCampusId = isGroupAdmin ? null : activeCampusId;
      const data = await documentsApi.explore(folderId, exploreCampusId);
      if (data) {
        const rawFolders = data.folders || data.subfolders || [];
        const mappedFolders = rawFolders.map((f) => ({
          id: f.id || f.folder_id || f._id,
          name: f.name || f.folder_name || f.title || 'Folder',
          parentId: f.parentId || f.parent_folder_id || folderId,
          campusId: f.campus_id || f.campusId || activeCampusId,
          createdAt: f.createdAt || f.created_at || new Date().toISOString(),
          createdBy: f.created_by || f.created_by_user_id || f.created_by_id || f.user_id || f.creator_id || f.owner_id || f.uploaded_by || f.owner || f.uploader || null,
          createdByName: f.created_by_name || f.creator_name || f.user_name || null,
          createdByRole: f.created_by_role || f.creator_role || f.role || null,
          createdByEmail: f.created_by_email || f.creator_email || f.user_email || f.email || null,
          files_count: f.files_count ?? f.document_count ?? f.documentCount,
          document_count: f.document_count ?? f.files_count ?? f.documentCount,
          subfolder_count: f.subfolder_count ?? f.subfolderCount,
          total_files_count: f.total_files_count ?? f.total_document_count ?? f.totalFilesCount,
          total_document_count: f.total_document_count ?? f.total_files_count ?? f.totalDocumentCount,
          total_subfolders_count: f.total_subfolders_count ?? f.totalSubfoldersCount,
          total_size_bytes: f.total_size_bytes ?? f.totalSizeBytes,
        }));
        const apiFolders = mappedFolders.filter(isItemVisibleForUser);
        setFolders(apiFolders);
        if (!folderId) {
          setCampusRootFolders(apiFolders);
        }

        setFolderNameMap((prev) => {
          const next = { ...prev };
          apiFolders.forEach((f) => {
            if (f.id && f.name) next[f.id] = f.name;
          });
          return next;
        });

        // Seed folder stats from explore payload
        setFolderStatsMap((prev) => {
          const next = { ...prev };
          apiFolders.forEach((f) => {
            if (f.id) {
              next[f.id] = {
                folder_id: f.id,
                files_count: f.files_count,
                document_count: f.document_count,
                subfolder_count: f.subfolder_count,
                total_files_count: f.total_files_count,
                total_document_count: f.total_document_count,
                total_subfolders_count: f.total_subfolders_count,
                total_size_bytes: f.total_size_bytes,
              };
            }
          });
          return next;
        });

        // Asynchronously query the dedicated GET /documents/folders/files-count endpoint
        documentsApi
          .getFoldersCounts({
            parentFolderId: folderId,
            campusId: isGroupAdmin ? null : activeCampusId,
          })
          .then((countRes) => {
            if (countRes && Array.isArray(countRes.folders)) {
              setFolderStatsMap((prev) => {
                const next = { ...prev };
                countRes.folders.forEach((item) => {
                  const id = item.folder_id || item.id;
                  if (id) {
                    next[id] = {
                      ...next[id],
                      ...item,
                    };
                  }
                });
                return next;
              });
            }
          })
          .catch((err) => {
            console.warn('Folder stats query notice:', err?.message || err);
          });

        const rawFiles = data.documents || data.files || [];
        const mappedFiles = rawFiles.map((doc) => ({
          id: doc.id || doc.document_id || doc._id,
          name: doc.document_name || doc.name || doc.file_name || doc.original_name || doc.title || 'Untitled Document',
          size: doc.size || doc.file_size || 0,
          type: doc.type || doc.mime_type || doc.mimeType || 'application/octet-stream',
          url: doc.url || doc.file_url || '#',
          mimeType: doc.mimeType || doc.mime_type || doc.type || '',
          folderId: doc.folderId || doc.folder_id || folderId,
          campusId: doc.campus_id || doc.campusId || activeCampusId,
          createdAt: doc.createdAt || doc.created_at || doc.uploaded_at || new Date().toISOString(),
          createdBy: doc.created_by || doc.created_by_user_id || doc.created_by_id || doc.uploaded_by || doc.uploaded_by_user_id || doc.uploaded_by_id || doc.user_id || doc.uploader_id || doc.userId || doc.owner_id || doc.owner || doc.uploader || null,
          createdByName: doc.uploaded_by_name || doc.created_by_name || doc.user_name || null,
          createdByRole: doc.created_by_role || doc.uploaded_by_role || doc.role || null,
          createdByEmail: doc.created_by_email || doc.uploaded_by_email || doc.uploader_email || doc.user_email || doc.email || null,
        }));
        const apiFiles = mappedFiles.filter(isItemVisibleForUser);
        setFiles(apiFiles);
        if (!folderId) {
          setCampusRootFiles(apiFiles);
        }

        if (Array.isArray(data.breadcrumbs) && data.breadcrumbs.length > 0) {
          setServerBreadcrumbs(data.breadcrumbs);
        } else {
          setServerBreadcrumbs([]);
        }
      }
    } catch (err) {
      console.error('Failed to load documents directory:', err);
      if (err?.response?.status === 403) {
        setDirectoryError('Access denied: You do not have permission to view documents in this campus directory.');
      } else {
        setDirectoryError(err.message || 'Failed to connect to server. Please try again.');
      }
    } finally {
      setIsLoadingDirectory(false);
    }
  }, [activeCampusId, isGroupAdmin, isItemVisibleForUser]);

  // Initial load and campus switch
  useEffect(() => {
    if (!activeCampusId || !hasDocsAccess) return;

    const timer = setTimeout(() => {
      setCurrentFolderId(null);
      setActiveAdminContext(null);
      setSelectedItems({});
      setIsSelectionMode(false);
      setSearchResults(null);
      setSearchQuery('');
      setDebouncedQuery('');
      fetchDirectory(null);
    }, 0);

    return () => clearTimeout(timer);
  }, [activeCampusId, hasDocsAccess, fetchDirectory]);

  // Debounced search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Execute Drive-Wide Search
  useEffect(() => {
    if (!debouncedQuery) {
      const resetTimer = setTimeout(() => {
        setSearchResults(null);
        setIsSearchingDrive(false);
      }, 0);
      return () => clearTimeout(resetTimer);
    }

    let isMounted = true;
    const searchTimer = setTimeout(() => {
      setIsSearchingDrive(true);

      documentsApi
        .search(debouncedQuery, isGroupAdmin ? null : activeCampusId)
        .then((results) => {
          if (!isMounted) return;
          setSearchResults({
            folders: (results.folders || results.subfolders || []).map((f) => ({
              id: f.id || f.folder_id || f._id,
              name: f.name || f.folder_name || f.title || 'Folder',
              createdAt: f.createdAt || f.created_at || new Date().toISOString(),
              campusId: f.campus_id || f.campusId || activeCampusId,
              createdBy: f.created_by || f.created_by_user_id || f.created_by_id || f.user_id || f.creator_id || f.owner_id || f.uploaded_by || f.owner || f.uploader || null,
              createdByName: f.created_by_name || f.creator_name || f.user_name || null,
              createdByRole: f.created_by_role || f.creator_role || f.role || null,
              createdByEmail: f.created_by_email || f.creator_email || f.user_email || f.email || null,
            })).filter(isItemVisibleForUser),
            files: (results.documents || results.files || []).map((doc) => ({
              id: doc.id || doc.document_id || doc._id,
              name: doc.document_name || doc.name || doc.file_name || doc.original_name || doc.title || 'Untitled Document',
              size: doc.size || doc.file_size || 0,
              url: doc.url || doc.file_url || '#',
              type: doc.type || doc.mime_type || doc.mimeType || '',
              mimeType: doc.mimeType || doc.mime_type || doc.type || '',
              campusId: doc.campus_id || doc.campusId || activeCampusId,
              createdAt: doc.createdAt || doc.created_at || doc.uploaded_at || new Date().toISOString(),
              createdBy: doc.created_by || doc.created_by_user_id || doc.created_by_id || doc.uploaded_by || doc.uploaded_by_user_id || doc.uploaded_by_id || doc.user_id || doc.uploader_id || doc.userId || doc.owner_id || doc.owner || doc.uploader || null,
              createdByName: doc.uploaded_by_name || doc.created_by_name || doc.user_name || null,
              createdByRole: doc.created_by_role || doc.uploaded_by_role || doc.role || null,
              createdByEmail: doc.created_by_email || doc.uploaded_by_email || doc.uploader_email || doc.user_email || doc.email || null,
            })).filter(isItemVisibleForUser),
          });
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error('Drive search failed:', err);
        })
        .finally(() => {
          if (isMounted) setIsSearchingDrive(false);
        });
    }, 0);

    return () => {
      isMounted = false;
      clearTimeout(searchTimer);
    };
  }, [debouncedQuery, activeCampusId, isGroupAdmin, isItemVisibleForUser]);

  // Helper to identify and extract clean creator info
  const getCreatorIdentity = useCallback((item) => {
    if (!item) return null;
    const rawCreator = item.createdBy;
    const creatorId = typeof rawCreator === 'object' && rawCreator !== null
      ? String(rawCreator.id || rawCreator._id || rawCreator.user_id || '').trim()
      : String(rawCreator || '').trim();
    const creatorName = item.createdByName || (typeof rawCreator === 'object' ? (rawCreator.name || rawCreator.username) : null);
    const creatorEmail = item.createdByEmail || (typeof rawCreator === 'object' ? rawCreator.email : null);
    const creatorRole = String(item.createdByRole || item.role || (typeof rawCreator === 'object' ? rawCreator.role : '')).toLowerCase();

    // 1. Direct role flag
    let isGA = creatorRole === 'director' || creatorRole === 'group_admin';

    // 2. Cross-reference with loaded admin users
    let matchedUser = null;
    if (Array.isArray(users) && users.length > 0) {
      matchedUser = users.find((u) => {
        const uId = String(u.id || '').trim();
        const uEmail = (u.email || '').trim().toLowerCase();
        return (
          (creatorId && uId === creatorId) ||
          (creatorEmail && uEmail && uEmail === creatorEmail.toLowerCase())
        );
      });
      if (matchedUser && (matchedUser.role === 'director' || matchedUser.role === 'group_admin' || matchedUser.role === ROLES.GROUP_ADMIN || matchedUser.role === ROLES.DIRECTOR)) {
        isGA = true;
      }
    }

    // 3. Fallback heuristic for admin tokens
    if (!isGA) {
      isGA = Boolean(creatorId && creatorId !== String(user?.id) && (creatorRole.includes('admin') || (creatorName && creatorName.toLowerCase().includes('admin'))));
    }

    if (!isGA) return null;

    const id = creatorId || matchedUser?.id || creatorEmail || creatorName || 'group-admin';
    const name = creatorName || matchedUser?.name || (creatorEmail ? creatorEmail.split('@')[0] : 'Admin');
    const email = creatorEmail || matchedUser?.email || '';

    return { id, name, email, role: 'group_admin' };
  }, [user, users]);

  // Helper to check if an item was created/uploaded by a Group Admin
  const isGroupAdminItem = useCallback((item) => {
    if (!item) return false;
    return Boolean(getCreatorIdentity(item));
  }, [getCreatorIdentity]);

  // All files & folders uploaded by Group Admins
  const groupAdminFiles = useMemo(() => {
    const sourceFiles = campusRootFiles.length > 0 ? campusRootFiles : files;
    return sourceFiles.filter(isGroupAdminItem);
  }, [campusRootFiles, files, isGroupAdminItem]);

  const groupAdminFolders = useMemo(() => {
    const sourceFolders = campusRootFolders.length > 0 ? campusRootFolders : folders;
    return sourceFolders.filter(isGroupAdminItem);
  }, [campusRootFolders, folders, isGroupAdminItem]);

  const totalGroupAdminItems = groupAdminFiles.length + groupAdminFolders.length;

  // Extract dedicated folder list for each Group Admin using their actual name
  const groupAdminFoldersList = useMemo(() => {
    if (!isOwner && !isSuperAdmin) return [];

    const adminsMap = {};

    // 1. Register from user accounts assigned to this campus
    if (Array.isArray(users)) {
      users.forEach((u) => {
        const isGA = u.role === 'director' || u.role === 'group_admin' || u.role === ROLES.GROUP_ADMIN || u.role === ROLES.DIRECTOR;
        if (!isGA) return;
        const cids = (u.campusIds || u.campus_ids || []).map(String);
        const matchesCampus = !activeCampusId || activeCampusId === 'all' || cids.includes('all') || cids.includes(String(activeCampusId));
        if (matchesCampus) {
          const uid = String(u.id);
          const rawName = u.name || (u.email ? u.email.split('@')[0] : 'Admin');
          adminsMap[uid] = {
            id: uid,
            name: rawName,
            email: u.email || '',
            files: [],
            folders: [],
            latestCreatedAt: null,
          };
        }
      });
    }

    // 2. Register from actual uploaded files and folders
    groupAdminFolders.forEach((f) => {
      const creator = getCreatorIdentity(f);
      if (!creator || !creator.id) return;
      const uid = String(creator.id);
      const prev = adminsMap[uid] || {
        id: uid,
        name: creator.name || (creator.email ? creator.email.split('@')[0] : 'Admin'),
        email: creator.email || '',
        files: [],
        folders: [],
        latestCreatedAt: null,
      };
      const bestName = (!prev.name || prev.name.toLowerCase() === 'group admin') && creator.name ? creator.name : prev.name;
      const latestDate = f.createdAt && (!prev.latestCreatedAt || new Date(f.createdAt) > new Date(prev.latestCreatedAt)) ? f.createdAt : prev.latestCreatedAt;
      adminsMap[uid] = {
        ...prev,
        name: bestName,
        latestCreatedAt: latestDate,
        folders: [...prev.folders, f],
      };
    });

    groupAdminFiles.forEach((file) => {
      const creator = getCreatorIdentity(file);
      if (!creator || !creator.id) return;
      const uid = String(creator.id);
      const prev = adminsMap[uid] || {
        id: uid,
        name: creator.name || (creator.email ? creator.email.split('@')[0] : 'Admin'),
        email: creator.email || '',
        files: [],
        folders: [],
        latestCreatedAt: null,
      };
      const bestName = (!prev.name || prev.name.toLowerCase() === 'group admin') && creator.name ? creator.name : prev.name;
      const latestDate = file.createdAt && (!prev.latestCreatedAt || new Date(file.createdAt) > new Date(prev.latestCreatedAt)) ? file.createdAt : prev.latestCreatedAt;
      adminsMap[uid] = {
        ...prev,
        name: bestName,
        latestCreatedAt: latestDate,
        files: [...prev.files, file],
      };
    });

    const allAdmins = Object.values(adminsMap);
    const withUploads = allAdmins.filter((a) => a.files.length > 0 || a.folders.length > 0);
    const targetAdmins = withUploads.length > 0 ? withUploads : allAdmins;

    return targetAdmins.map((admin) => ({
      id: `__group_admin_${admin.id}__`,
      adminId: admin.id,
      name: admin.name,
      isVirtualGroupAdminFolder: true,
      createdAt: admin.latestCreatedAt || new Date().toISOString(),
      items_count: admin.files.length + admin.folders.length,
      files_count: admin.files.length,
      document_count: admin.files.length,
      subfolder_count: admin.folders.length,
      adminFiles: admin.files,
      adminFolders: admin.folders,
    }));
  }, [isOwner, isSuperAdmin, users, activeCampusId, groupAdminFolders, groupAdminFiles, getCreatorIdentity]);

  // Derive folder admin mapping directly from group admin folders
  const baseFolderAdminOwnerMap = useMemo(() => {
    const map = {};
    if (Array.isArray(groupAdminFoldersList)) {
      groupAdminFoldersList.forEach((admin) => {
        const adminObj = {
          id: admin.id,
          name: admin.name,
          adminId: admin.adminId,
          isVirtualFolder: true,
        };
        (admin.adminFolders || []).forEach((f) => {
          if (f?.id) {
            map[String(f.id)] = adminObj;
          }
        });
      });
    }
    return map;
  }, [groupAdminFoldersList]);

  // Build Breadcrumbs Trail
  const breadcrumbTrail = useMemo(() => {
    // 1. If inside an admin's dedicated virtual folder:
    if (isGroupAdminFolder(currentFolderId)) {
      const activeAdmin = groupAdminFoldersList.find((af) => af.id === currentFolderId);
      const name = activeAdmin?.name || activeAdminContext?.name || folderNameMap[currentFolderId] || 'Admin';
      return [
        {
          id: currentFolderId,
          name,
          isVirtualFolder: true,
        },
      ];
    }

    if (!currentFolderId) return [];

    let baseTrail = [];
    if (serverBreadcrumbs.length > 0) {
      baseTrail = serverBreadcrumbs
        .map((bc) => ({
          id: bc.id || bc.folder_id,
          name: bc.name || bc.folder_name,
        }))
        .filter((bc) => {
          const name = (bc.name || '').trim().toLowerCase();
          return (
            name &&
            name !== 'root' &&
            name !== 'drive' &&
            name !== (campusDisplayName || '').toLowerCase()
          );
        });
    }

    if (baseTrail.length === 0) {
      const trail = [];
      let curId = currentFolderId;
      let guard = 0;
      while (curId && guard < 10) {
        guard++;
        const found = folders.find((f) => String(f.id) === String(curId));
        const name = found?.name || folderNameMap[curId] || `Folder ${curId}`;
        trail.unshift({ id: curId, name });
        curId = found?.parentId || null;
      }
      baseTrail = trail.filter((bc) => {
        const name = (bc.name || '').trim().toLowerCase();
        return (
          name &&
          name !== 'root' &&
          name !== 'drive' &&
          name !== (campusDisplayName || '').toLowerCase()
        );
      });
    }

    // 2. Prepend Group Admin folder if inside an admin's subfolder
    if ((isOwner || isSuperAdmin) && baseTrail.length > 0) {
      const adminOwner =
        activeAdminContext ||
        baseFolderAdminOwnerMap[String(currentFolderId)] ||
        (baseTrail[0]?.id ? baseFolderAdminOwnerMap[String(baseTrail[0].id)] : null);

      if (adminOwner) {
        const alreadyHasAdmin = baseTrail.some(
          (b) => String(b.id) === String(adminOwner.id) || b.name === adminOwner.name
        );
        if (!alreadyHasAdmin) {
          baseTrail = [
            {
              id: adminOwner.id,
              name: adminOwner.name,
              isVirtualFolder: true,
            },
            ...baseTrail,
          ];
        }
      }
    }

    return baseTrail;
  }, [
    currentFolderId,
    groupAdminFoldersList,
    activeAdminContext,
    baseFolderAdminOwnerMap,
    folderNameMap,
    serverBreadcrumbs,
    campusDisplayName,
    folders,
    isOwner,
    isSuperAdmin,
  ]);

  // Visible Folders in current folder
  const currentFolders = useMemo(() => {
    // 1. If inside an admin's virtual folder:
    if ((isOwner || isSuperAdmin) && isGroupAdminFolder(currentFolderId)) {
      const activeAdmin = groupAdminFoldersList.find((af) => af.id === currentFolderId);
      if (activeAdmin) return activeAdmin.adminFolders;
      return groupAdminFolders;
    }

    // 2. Root directory:
    if (currentFolderId === null) {
      const rootFolders = folders.filter((f) => {
        const isRoot = !f.parentId || f.parentId === 'null' || f.parentId === null;
        if (!isRoot) return false;
        if (isOwner || isSuperAdmin) {
          return !isGroupAdminItem(f);
        }
        return true;
      });

      // For Owner & Super Admin: render each Group Admin's dedicated folder with their name!
      if (isOwner || isSuperAdmin) {
        return [...groupAdminFoldersList, ...rootFolders];
      }

      return rootFolders;
    }

    // 3. Inside standard subfolders:
    return folders.filter((f) => String(f.parentId) === String(currentFolderId));
  }, [folders, currentFolderId, isOwner, isSuperAdmin, isGroupAdminItem, groupAdminFoldersList, groupAdminFolders]);

  // Visible Files in current folder
  const currentFiles = useMemo(() => {
    // 1. If inside an admin's virtual folder:
    if ((isOwner || isSuperAdmin) && isGroupAdminFolder(currentFolderId)) {
      const activeAdmin = groupAdminFoldersList.find((af) => af.id === currentFolderId);
      if (activeAdmin) return activeAdmin.adminFiles;
      return groupAdminFiles;
    }

    // 2. Root directory:
    if (currentFolderId === null) {
      return files.filter((f) => {
        const isRoot = !f.folderId || f.folderId === 'null' || f.folderId === null;
        if (!isRoot) return false;
        // Exclude Group Admin files from root because they live inside their admin folder!
        if (isOwner || isSuperAdmin) {
          return !isGroupAdminItem(f);
        }
        return true;
      });
    }

    // 3. Inside standard subfolders:
    return files.filter((f) => String(f.folderId) === String(currentFolderId));
  }, [files, currentFolderId, isOwner, isSuperAdmin, isGroupAdminItem, groupAdminFoldersList, groupAdminFiles]);

  // Group items by time periods (sorted by sortBy and sortOrder)
  const groupedSections = useMemo(() => {
    const sortFn = (a, b) => {
      if (sortBy === 'name') {
        const nameA = (a.name || '').toLowerCase();
        const nameB = (b.name || '').toLowerCase();
        return sortOrder === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
      }
      // date sort (createdAt)
      const timeA = new Date(a.createdAt || 0).getTime();
      const timeB = new Date(b.createdAt || 0).getTime();
      return sortOrder === 'asc' ? timeA - timeB : timeB - timeA;
    };

    const sortedFolders = [...currentFolders].sort(sortFn);
    const sortedFiles = [...currentFiles].sort(sortFn);

    const groups = {
      'Last week': { folders: [], files: [] },
      'Earlier this month': { folders: [], files: [] },
      'Last month': { folders: [], files: [] },
    };

    sortedFolders.forEach((f) => {
      const g = getTimeGroup(f.createdAt);
      if (groups[g]) groups[g].folders.push(f);
      else groups['Last month'].folders.push(f);
    });

    sortedFiles.forEach((file) => {
      const g = getTimeGroup(file.createdAt);
      if (groups[g]) groups[g].files.push(file);
      else groups['Last month'].files.push(file);
    });

    return groups;
  }, [currentFolders, currentFiles, sortBy, sortOrder]);

  const toggleGroupCollapse = (groupName) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const getFolderItemCount = (folderId, folder = null) => {
    if (folder?.isVirtualGroupAdminFolder || isGroupAdminFolder(folderId)) {
      const activeAdmin = groupAdminFoldersList.find((af) => af.id === folderId);
      return activeAdmin?.items_count ?? folder?.items_count ?? totalGroupAdminItems;
    }

    // If the directory currently has visible child items loaded in state
    const subF = folders.filter((f) => String(f.parentId) === String(folderId)).length;
    const subDoc = files.filter((d) => String(d.folderId) === String(folderId)).length;
    const inMemoryCount = subF + subDoc;

    if (inMemoryCount > 0) {
      return inMemoryCount;
    }

    const stats = folderStatsMap[folderId] || folder;
    if (stats) {
      const filesCount = stats.files_count ?? stats.document_count;
      const subfolderCount = stats.subfolder_count;
      if (filesCount !== undefined || subfolderCount !== undefined) {
        return (Number(filesCount) || 0) + (Number(subfolderCount) || 0);
      }
      if (stats.total_files_count !== undefined) {
        return Number(stats.total_files_count) + (Number(stats.total_subfolders_count) || 0);
      }
      if (stats.total_document_count !== undefined) {
        return Number(stats.total_document_count);
      }
    }
    return inMemoryCount;
  };

  // Navigation into a folder
  const navigateToFolder = (folderId, folderName = null) => {
    if (isGroupAdminFolder(folderId)) {
      const activeAdmin = groupAdminFoldersList.find((af) => af.id === folderId);
      const adminObj = {
        id: folderId,
        name: activeAdmin?.name || folderName || 'Admin',
        adminId: activeAdmin?.adminId || null,
        isVirtualFolder: true,
      };
      setActiveAdminContext(adminObj);
      setServerBreadcrumbs([]);
      setCurrentFolderId(folderId);
      if (folderName) {
        setFolderNameMap((prev) => ({ ...prev, [folderId]: folderName }));
      }
      setSelectedItems({});
      setActiveItemId(null);
      setActiveMenuId(null);
      return;
    }
    if (folderId === null) {
      setActiveAdminContext(null);
      setServerBreadcrumbs([]);
      setCurrentFolderId(null);
      setSelectedItems({});
      setActiveItemId(null);
      setActiveMenuId(null);
      fetchDirectory(null);
      return;
    }

    // Subfolder navigation: retain or discover admin context
    const adminForFolder =
      activeAdminContext ||
      baseFolderAdminOwnerMap[String(folderId)] ||
      null;
    if (adminForFolder) {
      setActiveAdminContext(adminForFolder);
    } else {
      setActiveAdminContext(null);
    }

    setCurrentFolderId(folderId);
    if (folderId && folderName) {
      setFolderNameMap((prev) => ({ ...prev, [folderId]: folderName }));
    }
    setSelectedItems({});
    setActiveItemId(null);
    setActiveMenuId(null);
    fetchDirectory(folderId);
  };

  // Toggle selection of a single item
  const toggleSelectItem = (item, type, e) => {
    if (e) e.stopPropagation();
    setSelectedItems((prev) => {
      const next = { ...prev };
      if (next[item.id]) {
        delete next[item.id];
        if (Object.keys(next).length === 0) {
          setIsSelectionMode(false);
        }
      } else {
        next[item.id] = {
          id: item.id,
          type,
          name: item.name,
          size: item.size || 0,
          url: item.url || '',
        };
        setIsSelectionMode(true);
      }
      return next;
    });
  };

  // Toggle Select All
  const totalVisibleItems = currentFolders.length + currentFiles.length;
  const handleToggleSelectAll = () => {
    const selectedCount = Object.keys(selectedItems).length;
    if (selectedCount === totalVisibleItems && totalVisibleItems > 0) {
      setSelectedItems({});
    } else {
      const next = {};
      currentFolders.forEach((f) => {
        next[f.id] = { id: f.id, type: 'folder', name: f.name };
      });
      currentFiles.forEach((f) => {
        next[f.id] = { id: f.id, type: 'file', name: f.name, size: f.size, url: f.url };
      });
      setSelectedItems(next);
      setIsSelectionMode(true);
    }
  };

  // Feature 1: Drag and Drop handlers
  const handleDragStart = (e, item, type) => {
    e.stopPropagation();
    const isSelected = !!selectedItems[item.id];
    let payload;

    if (isSelected && Object.keys(selectedItems).length > 1) {
      payload = {
        mode: 'bulk',
        items: Object.values(selectedItems),
      };
    } else {
      payload = {
        mode: 'single',
        items: [{ id: item.id, type, name: item.name }],
      };
    }

    const jsonStr = JSON.stringify(payload);
    e.dataTransfer.setData('application/json', jsonStr);
    e.dataTransfer.setData('text/plain', jsonStr);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnFolder = async (e, destFolderId) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverFolderId(null);

    try {
      const raw = e.dataTransfer.getData('application/json') || e.dataTransfer.getData('text/plain');
      if (!raw) return;
      const data = JSON.parse(raw);
      const items = data.items || (data.id ? [data] : []);

      const docIds = items.filter((i) => i.type === 'file').map((i) => i.id);
      const folderIds = items
        .filter((i) => i.type === 'folder' && String(i.id) !== String(destFolderId))
        .map((i) => i.id);

      const totalCount = docIds.length + folderIds.length;
      if (totalCount === 0) return;

      const destFolder = folders.find((f) => String(f.id) === String(destFolderId));
      if (destFolderId && !destFolder && !isSuperAdmin) {
        console.warn('Destination folder not accessible');
        return;
      }
      if (isGroupAdmin && items.some((item) => !isItemVisibleForUser(item))) {
        alert('Access denied: You can only move your own items.');
        return;
      }
      const targetName = destFolder?.name || 'Destination Folder';

      setOperationModalConfig({
        isOpen: true,
        type: 'move',
        status: 'progress',
        title: totalCount === 1 ? 'Moving Item...' : `Moving ${totalCount} Items...`,
        subtitle: `Relocating items into "${targetName}". Please keep this tab open.`,
        currentFileName: items[0]?.name || '',
        targetFolderName: targetName,
        currentStep: 1,
        totalSteps: totalCount,
        percent: 30,
        errorMessage: '',
      });

      if (items.length === 1 && docIds.length === 1) {
        await documentsApi.moveFile(docIds[0], destFolderId);
      } else if (items.length === 1 && folderIds.length === 1) {
        await documentsApi.moveFolder(folderIds[0], destFolderId);
      } else if (docIds.length > 0 || folderIds.length > 0) {
        try {
          await documentsApi.bulkMove(docIds, folderIds, destFolderId);
        } catch {
          for (let i = 0; i < docIds.length; i++) {
            await documentsApi.moveFile(docIds[i], destFolderId);
            setOperationModalConfig((prev) => ({
              ...prev,
              percent: Math.min(90, Math.round(30 + ((i + 1) / totalCount) * 60)),
            }));
          }
          for (let i = 0; i < folderIds.length; i++) {
            await documentsApi.moveFolder(folderIds[i], destFolderId);
            setOperationModalConfig((prev) => ({
              ...prev,
              percent: Math.min(95, Math.round(30 + ((docIds.length + i + 1) / totalCount) * 60)),
            }));
          }
        }
      }

      setOperationModalConfig((prev) => ({
        ...prev,
        status: 'success',
        percent: 100,
        title: 'Items Moved Successfully!',
        subtitle: `${totalCount} ${totalCount === 1 ? 'item has' : 'items have'} been moved to "${targetName}".`,
      }));

      setSelectedItems({});
      setIsSelectionMode(false);
      fetchDirectory(currentFolderId);

      setTimeout(() => {
        setOperationModalConfig((prev) => (prev.status === 'success' ? { ...prev, isOpen: false } : prev));
      }, 1500);
    } catch (err) {
      console.error('Drag & drop move failed:', err);
      const errMsg = err?.response?.status === 403
        ? 'Access denied: You do not have permission to move item(s) to this destination.'
        : (err?.response?.data?.message || err.message || 'Failed to move item(s).');
      setOperationModalConfig((prev) => ({
        ...prev,
        status: 'error',
        title: 'Move Failed',
        subtitle: errMsg,
        errorMessage: errMsg,
      }));
    }
  };

  // Feature 5: Move To Modal handlers
  const openMoveModal = (items) => {
    const list = Array.isArray(items) ? items : [items];
    setMoveModalConfig({ isOpen: true, items: list });
    setMoveModalTargetFolderId(null);
    setMoveModalBreadcrumbs([]);
  };

  const handleMoveModalSelectFolder = (folder) => {
    setMoveModalBreadcrumbs((prev) => [...prev, { id: folder.id, name: folder.name }]);
    setMoveModalTargetFolderId(folder.id);
  };

  const handleMoveModalNavigateUp = () => {
    const updatedBc = [...moveModalBreadcrumbs];
    updatedBc.pop();
    const parent = updatedBc[updatedBc.length - 1];
    setMoveModalBreadcrumbs(updatedBc);
    setMoveModalTargetFolderId(parent ? parent.id : null);
  };

  const handleMoveModalResetToRoot = () => {
    setMoveModalTargetFolderId(null);
    setMoveModalBreadcrumbs([]);
  };

  const handleConfirmMoveTo = async () => {
    const docIds = moveModalConfig.items.filter((i) => i.type === 'file').map((i) => i.id);
    const folderIds = moveModalConfig.items.filter((i) => i.type === 'folder').map((i) => i.id);

    // Prevent moving folder into itself
    const filteredFolderIds = folderIds.filter((id) => String(id) !== String(moveModalTargetFolderId));
    const totalCount = docIds.length + filteredFolderIds.length;
    if (totalCount === 0) {
      setMoveModalConfig({ isOpen: false, items: [] });
      return;
    }

    if (isGroupAdmin && moveModalConfig.items.some((item) => !isItemVisibleForUser(item))) {
      alert('Access denied: You can only move your own items.');
      setMoveModalConfig({ isOpen: false, items: [] });
      return;
    }

    const targetName = moveModalTargetFolderId
      ? moveModalBreadcrumbs[moveModalBreadcrumbs.length - 1]?.name || 'Selected Folder'
      : `${campusDisplayName} (Drive Root)`;

    setMoveModalConfig({ isOpen: false, items: [] });
    setOperationModalConfig({
      isOpen: true,
      type: 'move',
      status: 'progress',
      title: totalCount === 1 ? 'Moving Item...' : `Moving ${totalCount} Items...`,
      subtitle: `Relocating items into "${targetName}". Please keep this tab open.`,
      currentFileName: moveModalConfig.items[0]?.name || '',
      targetFolderName: targetName,
      currentStep: 1,
      totalSteps: totalCount,
      percent: 30,
      errorMessage: '',
    });

    setIsMovingItems(true);
    try {
      if (moveModalConfig.items.length === 1 && docIds.length === 1) {
        await documentsApi.moveFile(docIds[0], moveModalTargetFolderId);
      } else if (moveModalConfig.items.length === 1 && filteredFolderIds.length === 1) {
        await documentsApi.moveFolder(filteredFolderIds[0], moveModalTargetFolderId);
      } else if (docIds.length > 0 || filteredFolderIds.length > 0) {
        try {
          await documentsApi.bulkMove(docIds, filteredFolderIds, moveModalTargetFolderId);
        } catch {
          for (let i = 0; i < docIds.length; i++) {
            await documentsApi.moveFile(docIds[i], moveModalTargetFolderId);
            setOperationModalConfig((prev) => ({
              ...prev,
              percent: Math.min(90, Math.round(30 + ((i + 1) / totalCount) * 60)),
            }));
          }
          for (let i = 0; i < filteredFolderIds.length; i++) {
            await documentsApi.moveFolder(filteredFolderIds[i], moveModalTargetFolderId);
            setOperationModalConfig((prev) => ({
              ...prev,
              percent: Math.min(95, Math.round(30 + ((docIds.length + i + 1) / totalCount) * 60)),
            }));
          }
        }
      }

      setOperationModalConfig((prev) => ({
        ...prev,
        status: 'success',
        percent: 100,
        title: 'Items Moved Successfully!',
        subtitle: `${totalCount} ${totalCount === 1 ? 'item has' : 'items have'} been moved to "${targetName}".`,
      }));

      setSelectedItems({});
      setIsSelectionMode(false);
      fetchDirectory(currentFolderId);

      setTimeout(() => {
        setOperationModalConfig((prev) => (prev.status === 'success' ? { ...prev, isOpen: false } : prev));
      }, 1500);
    } catch (err) {
      console.error('Move operation failed:', err);
      const errMsg = err?.response?.status === 403
        ? 'Access denied: You do not have permission to move item(s) to this destination.'
        : (err?.response?.data?.message || err.message || 'Failed to move item(s).');
      setOperationModalConfig((prev) => ({
        ...prev,
        status: 'error',
        title: 'Move Failed',
        subtitle: errMsg,
        errorMessage: errMsg,
      }));
    } finally {
      setIsMovingItems(false);
    }
  };

  // Feature 7: Delete Handlers with 3-Second Cooldown
  const requestDeleteFolder = (folder, e) => {
    if (e) e.stopPropagation();
    setActiveMenuId(null);
    setDeleteCooldown(3);
    setDeleteModalConfig({
      isOpen: true,
      type: 'folder',
      targetId: folder.id,
      targetName: folder.name,
      items: [{ id: folder.id, type: 'folder', name: folder.name }],
    });
  };

  const requestDeleteFile = (file, e) => {
    if (e) e.stopPropagation();
    setActiveMenuId(null);
    setDeleteCooldown(3);
    setDeleteModalConfig({
      isOpen: true,
      type: 'file',
      targetId: file.id,
      targetName: file.name,
      items: [{ id: file.id, type: 'file', name: file.name }],
    });
  };

  const requestBulkDelete = (e) => {
    if (e) e.stopPropagation();
    const items = Object.values(selectedItems);
    if (items.length === 0) return;
    setDeleteCooldown(3);
    setDeleteModalConfig({
      isOpen: true,
      type: 'bulk',
      targetId: null,
      targetName: `${items.length} items`,
      items,
    });
  };

  const handleConfirmDelete = async () => {
    if (deleteCooldown > 0) return;
    if (isGroupAdmin && deleteModalConfig.items.some((item) => !isItemVisibleForUser(item))) {
      alert('Access denied: You can only delete your own items.');
      setDeleteModalConfig({ isOpen: false, type: null, targetId: null, targetName: '', items: [] });
      return;
    }
    setIsDeleting(true);
    try {
      if (deleteModalConfig.type === 'folder') {
        await documentsApi.deleteFolder(deleteModalConfig.targetId);
      } else if (deleteModalConfig.type === 'file') {
        await documentsApi.deleteFile(deleteModalConfig.targetId);
      } else if (deleteModalConfig.type === 'bulk') {
        const docIds = deleteModalConfig.items.filter((i) => i.type === 'file').map((i) => i.id);
        const folderIds = deleteModalConfig.items.filter((i) => i.type === 'folder').map((i) => i.id);
        try {
          await documentsApi.bulkDelete(docIds, folderIds);
        } catch {
          for (const dId of docIds) {
            await documentsApi.deleteFile(dId);
          }
          for (const fId of folderIds) {
            await documentsApi.deleteFolder(fId);
          }
        }
      }
      setDeleteModalConfig({ isOpen: false, type: null, targetId: null, targetName: '', items: [] });
      setSelectedItems({});
      setIsSelectionMode(false);
      fetchDirectory(currentFolderId);
    } catch (err) {
      console.error('Delete operation failed:', err);
      const errMsg = err?.response?.status === 403
        ? 'Access denied: You do not have permission to delete this item.'
        : (err?.response?.data?.message || err.message || 'Failed to delete item(s).');
      alert(errMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  // Feature 4: Rename item
  const handleRenameItem = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    if (isGroupAdmin && !isItemVisibleForUser(editingItem)) {
      setRenameError('Access denied: You can only rename your own items.');
      return;
    }
    const baseName = (editingItem.name || '').trim();
    if (!baseName) {
      setRenameError('Please enter a valid name.');
      return;
    }

    const finalName = editingItem.extension ? `${baseName}${editingItem.extension}` : baseName;

    setRenameError(null);
    try {
      if (editingItem.type === 'folder') {
        await documentsApi.renameFolder(editingItem.id, finalName);
      } else {
        await documentsApi.renameFile(editingItem.id, finalName);
      }
      setEditingItem(null);
      setRenameError(null);
      fetchDirectory(currentFolderId);
    } catch (err) {
      console.error('Rename failed:', err);
      const errMsg = err?.response?.status === 403
        ? 'Access denied: You do not have permission to rename this item.'
        : (err?.response?.data?.message || err.message || 'Failed to rename item.');
      setRenameError(errMsg);
    }
  };

  // Feature 6: Copy file
  const handleCopyFile = async (file, e) => {
    if (e) e.stopPropagation();
    setActiveMenuId(null);
    if (isGroupAdmin && file && !isItemVisibleForUser(file)) {
      alert('Access denied: You can only duplicate your own files.');
      return;
    }
    try {
      await documentsApi.copyFile(file.id);
      fetchDirectory(currentFolderId);
    } catch (err) {
      console.error('Failed to copy document:', err);
      const errMsg = err?.response?.status === 403
        ? 'Access denied: You do not have permission to duplicate this file.'
        : (err?.response?.data?.message || 'Failed to duplicate file.');
      alert(errMsg);
    }
  };

  // Create folder
  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setIsSubmittingFolder(true);
    setFolderCreationError(null);
    try {
      const targetCampusId = (activeCampusId && activeCampusId !== 'all') ? activeCampusId : (user?.campusId || user?.campus_id || null);
      await documentsApi.createFolder(newFolderName.trim(), currentFolderId, targetCampusId);
      setNewFolderName('');
      setIsFolderModalOpen(false);
      fetchDirectory(currentFolderId);
    } catch (err) {
      const errMsg = err?.response?.status === 403
        ? 'Access denied: You do not have permission to create folders in this directory.'
        : (err?.response?.data?.message || err.message || 'Failed to create folder.');
      setFolderCreationError(errMsg);
    } finally {
      setIsSubmittingFolder(false);
    }
  };

  // File Upload with Real-time Progress Animation and Tab Protection
  const handleFileUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files || []);
    if (uploadedFiles.length === 0) return;

    const totalCount = uploadedFiles.length;
    const destName = breadcrumbTrail[breadcrumbTrail.length - 1]?.name || `${campusDisplayName} (Drive Root)`;

    setOperationModalConfig({
      isOpen: true,
      type: 'upload',
      status: 'progress',
      title: totalCount === 1 ? 'Uploading Document...' : `Uploading ${totalCount} Documents...`,
      subtitle: `Uploading to "${destName}". Please do not close this tab.`,
      currentFileName: uploadedFiles[0]?.name || '',
      targetFolderName: destName,
      currentStep: 1,
      totalSteps: totalCount,
      percent: 5,
      errorMessage: '',
    });

    let uploadedCount = 0;
    let hasError = false;
    let lastErrorMessage = '';

    for (let i = 0; i < totalCount; i++) {
      const file = uploadedFiles[i];
      setOperationModalConfig((prev) => ({
        ...prev,
        currentFileName: file.name,
        currentStep: i + 1,
      }));

      try {
        const targetCampusId = (activeCampusId && activeCampusId !== 'all') ? activeCampusId : (user?.campusId || user?.campus_id || null);
        await documentsApi.uploadFile(file, currentFolderId, targetCampusId, (filePercent) => {
          const overallPercent = Math.round(((i + filePercent / 100) / totalCount) * 100);
          setOperationModalConfig((prev) => ({
            ...prev,
            percent: Math.min(98, Math.max(prev.percent, overallPercent)),
          }));
          setUploadProgress(overallPercent);
        });
        uploadedCount++;
      } catch (err) {
        console.error(`Failed to upload file ${file.name}:`, err);
        hasError = true;
        if (err?.response?.status === 403) {
          lastErrorMessage = 'Access denied: You do not have permission to upload files to this directory.';
        } else {
          lastErrorMessage = err?.response?.data?.message || err.message || `Failed to upload ${file.name}`;
        }
      }
    }

    setUploadProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    if (!hasError || uploadedCount > 0) {
      setOperationModalConfig((prev) => ({
        ...prev,
        status: 'success',
        percent: 100,
        title: uploadedCount === 1 ? 'File Uploaded Successfully!' : `${uploadedCount} Files Uploaded!`,
        subtitle: `${uploadedCount} of ${totalCount} file${totalCount === 1 ? '' : 's'} successfully uploaded to "${destName}".`,
      }));

      fetchDirectory(currentFolderId);

      setTimeout(() => {
        setOperationModalConfig((prev) => (prev.status === 'success' ? { ...prev, isOpen: false } : prev));
      }, 1500);
    } else {
      setOperationModalConfig((prev) => ({
        ...prev,
        status: 'error',
        title: 'Upload Failed',
        subtitle: lastErrorMessage || 'Unable to upload documents. Please check your connection and try again.',
        errorMessage: lastErrorMessage,
      }));
    }
  };

  // Download single file
  const handleDownload = async (file, e) => {
    if (e) e.stopPropagation();
    setActiveMenuId(null);
    if (isGroupAdmin && file && !isItemVisibleForUser(file)) {
      alert('Access denied: You can only download your own files.');
      return;
    }
    try {
      await documentsApi.downloadFile(file.id, file.name);
    } catch {
      const link = document.createElement('a');
      link.href = file.url || '#';
      link.setAttribute('download', file.name);
      document.body.appendChild(link);
      link.click();
      link.remove();
    }
  };

  // Bulk ZIP download
  const handleBulkDownload = async () => {
    const selectedFiles = Object.values(selectedItems).filter((i) => i.type === 'file');
    if (selectedFiles.length === 0) return;
    if (isGroupAdmin && selectedFiles.some((f) => !isItemVisibleForUser(f))) {
      alert('Access denied: You can only download your own files.');
      return;
    }

    setIsBulkDownloading(true);
    try {
      const fileIds = selectedFiles.map((f) => f.id);
      await documentsApi.bulkDownloadZip(fileIds, `${campusDisplayName}_Documents.zip`);
    } catch (err) {
      console.error('Bulk zip download failed:', err);
    } finally {
      setIsBulkDownloading(false);
    }
  };

  // Open Preview
  const handleOpenPreview = async (file, e) => {
    if (e) e.stopPropagation();
    setActiveMenuId(null);
    if (isGroupAdmin && file && !isItemVisibleForUser(file)) {
      alert('Access denied: You can only preview your own files.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase();
    if (['csv'].includes(ext)) {
      setIsCsvPreviewLoading(true);
      try {
        const preview = await documentsApi.getCsvPreview(file.id, 50);
        setCsvPreviewData({ fileName: file.name, ...preview });
      } catch (err) {
        console.error('Failed to parse CSV preview:', err);
      } finally {
        setIsCsvPreviewLoading(false);
      }
    }

    setPreviewError(false);
    setPreviewingFile(file);

    try {
      if (!window.history.state?.levelUpDocPreview) {
        window.history.pushState({ levelUpDocPreview: true, fileId: file.id }, '', window.location.href);
      }
    } catch {
      // Ignore
    }
  };

  // Close Preview
  const closePreview = useCallback(() => {
    setPreviewingFile(null);
    setCsvPreviewData(null);
    try {
      if (window.history.state?.levelUpDocPreview) {
        window.history.back();
      }
    } catch {
      // Ignore
    }
  }, []);

  const selectedCount = Object.keys(selectedItems).length;
  const currentFolderName =
    breadcrumbTrail[breadcrumbTrail.length - 1]?.name || folderNameMap[currentFolderId] || 'Folder';
  const activeSearchResults = searchResults;

  if (!hasDocsAccess) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
        <div className="w-16 h-16 rounded-3xl bg-rose-50 text-rose-500 border border-rose-100 flex items-center justify-center shadow-sm mb-4">
          <AlertCircle className="w-8 h-8 stroke-[2.2]" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Access Restricted</h2>
        <p className="text-xs text-slate-500 mt-2 max-w-md leading-relaxed">
          You do not have permission to access Documents. Document access is restricted to Super Admins, Owners, and Directors only.
        </p>
        <button
          type="button"
          onClick={() => window.history.back()}
          className="mt-6 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-all cursor-pointer shadow-sm active:scale-98"
        >
          Return to Previous Page
        </button>
      </div>
    );
  }

  if ((isOwner || isGroupAdmin) && userCampusIds.length === 0 && !hasFullCampusAccess) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
        <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shadow-sm mb-4">
          <AlertTriangle className="w-8 h-8 stroke-[2.2]" />
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">No Campuses Assigned</h2>
        <p className="text-xs text-slate-500 mt-2 max-w-md leading-relaxed">
          You do not have any campuses assigned to your account yet. Please contact a Super Admin to allocate campuses to your account.
        </p>
      </div>
    );
  }

  return (
    <div
      className="space-y-4 select-none flex flex-col h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)]"
      onClick={() => {
        setActiveItemId(null);
        setActiveMenuId(null);
      }}
    >
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFileUpload}
      />

      {/* Modular Header Toolbar */}
      <DocsHeaderToolbar
        itemCountText={
          activeSearchResults
            ? `${activeSearchResults.folders.length + activeSearchResults.files.length} found`
            : isGroupAdminFolder(currentFolderId)
            ? `${currentFolders.length + currentFiles.length} items in ${breadcrumbTrail[breadcrumbTrail.length - 1]?.name || 'Admin'}`
            : `${currentFolders.length + currentFiles.length} items`
        }
        searchQuery={searchQuery}
        onSearchChange={(e) => setSearchQuery(e.target.value)}
        onClearSearch={() => {
          setSearchQuery('');
          setDebouncedQuery('');
          setSearchResults(null);
        }}
        onOpenFolderModal={() => setIsFolderModalOpen(true)}
        onUploadClick={() => fileInputRef.current?.click()}
        uploadProgress={uploadProgress}
        campusDisplayName={campusDisplayName}
        breadcrumbTrail={breadcrumbTrail}
        currentFolderId={currentFolderId}
        onNavigateToFolder={navigateToFolder}
        isSelectionMode={isSelectionMode}
        selectedCount={selectedCount}
        totalVisibleItems={totalVisibleItems}
        onToggleSelectionMode={() => {
          if (isSelectionMode || selectedCount > 0) {
            setIsSelectionMode(false);
            setSelectedItems({});
          } else {
            setIsSelectionMode(true);
          }
        }}
        onToggleSelectAll={handleToggleSelectAll}
        hasSearchResults={Boolean(activeSearchResults)}
        viewMode={viewMode}
        onViewModeChange={handleViewModeChange}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSortChange={handleSortChange}
      />

      {/* Explorer Canvas */}
      <div className="bg-white rounded-3xl shadow-xs flex-1 min-h-0 overflow-y-auto custom-scrollbar p-6 transition-all relative flex flex-col">
        {isSearchingDrive ? (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Search className="w-4 h-4 text-[#1865F2] animate-pulse" />
              <h3 className="text-xs font-extrabold text-slate-700">
                Searching across Drive for &quot;{debouncedQuery}&quot;...
              </h3>
            </div>
            <DirectorySkeletonGrid count={12} viewMode={viewMode} />
          </div>
        ) : activeSearchResults ? (
          /* Search Results View */
          <div className={`space-y-6 ${activeSearchResults.folders.length === 0 && activeSearchResults.files.length === 0 ? 'flex-1 flex flex-col justify-center' : ''}`}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  Search Results for &quot;{debouncedQuery}&quot;
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Found {activeSearchResults.folders.length} folder{activeSearchResults.folders.length !== 1 ? 's' : ''} and{' '}
                  {activeSearchResults.files.length} file{activeSearchResults.files.length !== 1 ? 's' : ''} across Drive
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDebouncedQuery('');
                  setSearchResults(null);
                }}
                className="text-xs font-bold text-[#1865F2] hover:underline cursor-pointer"
              >
                Clear Search
              </button>
            </div>

            {activeSearchResults.folders.length === 0 && activeSearchResults.files.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2 py-16 my-auto">
                <Search className="w-10 h-10 text-slate-300" />
                <h4 className="text-sm font-bold text-slate-700">No matching items found</h4>
                <p className="text-xs text-slate-400">Try a different keyword or file name.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4">
                {/* Search Folders */}
                {activeSearchResults.folders.map((folder) => (
                  <div
                    key={folder.id}
                    onClick={() => {
                      navigateToFolder(folder.id, folder.name);
                      setSearchQuery('');
                      setDebouncedQuery('');
                      setSearchResults(null);
                    }}
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:border-blue-200 hover:shadow-[0_12px_28px_rgba(24,101,242,0.08)] hover:-translate-y-1 transition-all duration-200 ease-out p-3.5 sm:p-4 flex flex-col justify-between items-center text-center relative cursor-pointer min-h-[160px] sm:min-h-[165px] group"
                  >
                    <div className="w-full flex items-center justify-between min-h-[20px]">
                      <span className="text-[10px] font-black uppercase text-[#1865F2] bg-blue-50 px-2 py-0.5 rounded-md">
                        Folder
                      </span>
                    </div>

                    <div className="w-full flex items-center justify-center py-1.5 relative my-auto">
                      <PremiumFolderIcon folderName={folder.name} className="w-20 h-16 sm:w-[86px] sm:h-[70px] group-hover:scale-[1.03] transition-transform duration-200 ease-out" />
                    </div>

                    <div className="w-full pt-1 flex flex-col items-center text-center">
                      <h4 className="font-bold text-slate-900 text-xs sm:text-[13px] truncate w-full text-center group-hover:text-[#1865F2] transition-colors leading-snug" title={folder.name}>
                        {folder.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-medium truncate w-full mt-0.5 text-center flex items-center justify-center gap-1">
                        <span>
                          {(() => {
                            const count = getFolderItemCount(folder.id, folder);
                            return typeof count === 'number' && count > 0
                              ? `${count} ${count === 1 ? 'item' : 'items'}`
                              : 'Folder';
                          })()}
                        </span>
                        <span className="text-slate-300">•</span>
                        <span>{formatUpdatedAgo(folder.createdAt)}</span>
                      </p>
                    </div>
                  </div>
                ))}

                {/* Search Files */}
                {activeSearchResults.files.map((file) => (
                  <div
                    key={file.id}
                    onClick={() => handleOpenPreview(file)}
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_12px_rgba(0,0,0,0.02)] hover:border-blue-200 hover:shadow-[0_12px_28px_rgba(24,101,242,0.08)] hover:-translate-y-1 transition-all duration-200 ease-out p-3.5 sm:p-4 flex flex-col justify-between items-center text-center relative cursor-pointer min-h-[160px] sm:min-h-[165px] group"
                  >
                    <div className="w-full flex items-center justify-between min-h-[20px]">
                      <span className="text-[10px] font-black uppercase text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md">
                        File
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => handleDownload(file, e)}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded-lg transition-colors cursor-pointer"
                          title="Download"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="w-full flex items-center justify-center py-1.5 relative my-auto">
                      <FlatDocIcon file={file} className="w-12 h-15 sm:w-13 sm:h-16 group-hover:scale-[1.03] transition-transform duration-200 ease-out" />
                    </div>

                    <div className="w-full pt-1 flex flex-col items-center text-center">
                      <h4 className="font-bold text-slate-900 text-xs sm:text-[13px] truncate w-full text-center group-hover:text-[#1865F2] transition-colors leading-snug" title={file.name}>
                        {file.name}
                      </h4>
                      <p className="text-[11px] text-slate-400 font-medium truncate w-full mt-0.5 text-center flex items-center justify-center gap-1">
                        <span>{formatFileSize(file.size)}</span>
                        <span className="text-slate-300">•</span>
                        <span>{formatUpdatedAgo(file.createdAt)}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : directoryError ? (
          /* Error State with Retry Action */
          <div className="flex-1 min-h-[380px] flex flex-col items-center justify-center space-y-4 text-center animate-in fade-in duration-200 py-16 my-auto">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center shadow-xs">
              <AlertCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Unable to load directory</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm">{directoryError}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDirectoryError(null);
                fetchDirectory(currentFolderId);
              }}
              className="h-10 px-4 rounded-xl bg-[#1865F2] hover:bg-[#1557d0] text-white font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-blue-500/20 active:scale-[0.98]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Try Again</span>
            </button>
          </div>
        ) : isLoadingDirectory ? (
          /* Skeleton Grid */
          <DirectorySkeletonGrid count={18} viewMode={viewMode} />
        ) : (
          <div className={`space-y-6 ${currentFolders.length === 0 && currentFiles.length === 0 ? 'flex-1 flex flex-col justify-center' : ''}`}>
            {currentFolders.length === 0 && currentFiles.length === 0 ? (
              /* Empty Directory State */
              <div className="flex-1 flex flex-col items-center justify-center space-y-4 text-center py-16 my-auto min-h-[360px]">
                <PremiumFolderIcon folderName="empty" className="w-20 h-16 opacity-80" />
                <div>
                  <h3 className="text-base font-bold text-slate-800">
                    {isGroupAdminFolder(currentFolderId)
                      ? `No items in ${breadcrumbTrail[breadcrumbTrail.length - 1]?.name || 'Admin'}'s folder yet`
                      : currentFolderId
                      ? `"${currentFolderName || 'Folder'}" is empty`
                      : 'No direct files in this directory'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 max-w-sm">
                    {isGroupAdminFolder(currentFolderId)
                      ? `Files and folders uploaded by ${breadcrumbTrail[breadcrumbTrail.length - 1]?.name || 'this admin'} will be displayed here.`
                      : 'Create new subfolders or upload files into this campus directory.'}
                  </p>
                </div>
                {!isGroupAdminFolder(currentFolderId) && (
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsFolderModalOpen(true)}
                      className="h-10 px-4 rounded-xl border border-[#1865F2]/25 bg-[#1865F2]/8 hover:bg-[#1865F2]/15 text-[#1865F2] font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-2xs"
                    >
                      <FolderPlus className="w-4 h-4" />
                      <span>New Folder</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="h-10 px-4 rounded-xl bg-[#1865F2] hover:bg-[#1557d0] text-white font-bold text-xs transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-blue-500/20"
                    >
                      <Upload className="w-4 h-4" />
                      <span>Upload File</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              /* Time Grouped Cards View */
              <div className="space-y-7 animate-in fade-in duration-200">
            {TIME_GROUP_ORDER.map((groupName) => {
              const group = groupedSections[groupName];
              if (!group || (group.folders.length === 0 && group.files.length === 0)) return null;

              const isCollapsed = Boolean(collapsedGroups[groupName]);
              const totalInGroup = group.folders.length + group.files.length;

              return (
                <div key={groupName} className="space-y-3">
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleGroupCollapse(groupName);
                    }}
                    className="flex items-center gap-2 py-2 px-1 cursor-pointer group/title select-none transition-colors"
                  >
                    <div className="w-5 h-5 rounded-md bg-slate-100 flex items-center justify-center text-slate-500 group-hover/title:bg-blue-50 group-hover/title:text-blue-600 transition-colors">
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          isCollapsed ? '-rotate-90' : 'rotate-0'
                        }`}
                      />
                    </div>
                    <span className="text-xs font-black tracking-tight text-slate-800 group-hover/title:text-blue-600 transition-colors">
                      {groupName}
                    </span>
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500">
                      {totalInGroup}
                    </span>
                  </div>

                  {!isCollapsed && (
                    viewMode === 'list' ? (
                      <div className="overflow-hidden border border-slate-200/80 rounded-2xl bg-white shadow-2xs">
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-black uppercase tracking-wider text-slate-400 select-none">
                                <th className="py-3 px-4 w-10 text-center">
                                  <span className="sr-only">Select</span>
                                </th>
                                <th className="py-3 px-4 min-w-[240px]">Name</th>
                                <th className="py-3 px-4">Type</th>
                                <th className="py-3 px-4">Size / Items</th>
                                <th className="py-3 px-4">Owner</th>
                                <th className="py-3 px-4">Modified</th>
                                <th className="py-3 px-4 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {/* Folder Rows */}
                              {group.folders.map((folder) => {
                                const isSelected = Boolean(selectedItems[folder.id]);
                                const isDragOver = dragOverFolderId === folder.id;
                                const isMenuOpen = activeMenuId === folder.id;
                                const count = getFolderItemCount(folder.id, folder);

                                return (
                                  <FolderTableRow
                                    key={folder.id}
                                    folder={folder}
                                    isSelected={isSelected}
                                    isDragOver={isDragOver}
                                    isMenuOpen={isMenuOpen}
                                    isActive={activeItemId === folder.id}
                                    isSelectionMode={isSelectionMode}
                                    itemsCount={count}
                                    folderStats={folderStatsMap[folder.id] || folder}
                                    onSelect={(f, e) => toggleSelectItem(f, 'folder', e)}
                                    onClick={(f, e) => {
                                      if (isSelectionMode || selectedCount > 0 || e.ctrlKey || e.metaKey || e.shiftKey) {
                                        toggleSelectItem(f, 'folder', e);
                                        setIsSelectionMode(true);
                                      } else {
                                        setActiveItemId(f.id);
                                      }
                                    }}
                                    onDoubleClick={(f) => navigateToFolder(f.id, f.name)}
                                    onDragStart={(e, f) => handleDragStart(e, f, 'folder')}
                                    onDragOver={(e, fId) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setDragOverFolderId(fId);
                                    }}
                                    onDragLeave={() => {
                                      if (dragOverFolderId === folder.id) setDragOverFolderId(null);
                                    }}
                                    onDrop={handleDropOnFolder}
                                    onToggleMenu={(fId) => setActiveMenuId(isMenuOpen ? null : fId)}
                                    onOpen={(f) => {
                                      setActiveMenuId(null);
                                      navigateToFolder(f.id, f.name);
                                    }}
                                    onRename={(f) => {
                                      setActiveMenuId(null);
                                      setEditingItem({ type: 'folder', id: f.id, name: f.name });
                                    }}
                                    onMove={(f) => {
                                      setActiveMenuId(null);
                                      openMoveModal({ id: f.id, type: 'folder', name: f.name });
                                    }}
                                    onDelete={(f, e) => requestDeleteFolder(f, e)}
                                  />
                                );
                              })}

                              {/* File Rows */}
                              {group.files.map((file) => {
                                const isSelected = Boolean(selectedItems[file.id]);
                                const isMenuOpen = activeMenuId === file.id;

                                return (
                                  <FileTableRow
                                    key={file.id}
                                    file={file}
                                    isSelected={isSelected}
                                    isMenuOpen={isMenuOpen}
                                    isActive={activeItemId === file.id}
                                    isSelectionMode={isSelectionMode}
                                    onSelect={(f, e) => toggleSelectItem(f, 'file', e)}
                                    onClick={(f, e) => {
                                      if (isSelectionMode || selectedCount > 0 || e.ctrlKey || e.metaKey || e.shiftKey) {
                                        toggleSelectItem(f, 'file', e);
                                        setIsSelectionMode(true);
                                      } else {
                                        setActiveItemId(f.id);
                                      }
                                    }}
                                    onDoubleClick={(f, e) => handleOpenPreview(f, e)}
                                    onDragStart={(e, f) => handleDragStart(e, f, 'file')}
                                    onToggleMenu={(fId) => setActiveMenuId(isMenuOpen ? null : fId)}
                                    onPreview={(f, e) => handleOpenPreview(f, e)}
                                    onDownload={(f, e) => handleDownload(f, e)}
                                    onCopy={(f, e) => handleCopyFile(f, e)}
                                    onRename={(f) => {
                                      setActiveMenuId(null);
                                      const { base, ext } = splitFileName(f.name);
                                      setEditingItem({ type: 'file', id: f.id, name: base, extension: ext, originalFullName: f.name });
                                    }}
                                    onMove={(f) => {
                                      setActiveMenuId(null);
                                      openMoveModal({ id: f.id, type: 'file', name: f.name });
                                    }}
                                    onDelete={(f, e) => requestDeleteFile(f, e)}
                                  />
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5 sm:gap-4 pt-1">
                        {/* Folder Cards */}
                        {group.folders.map((folder) => {
                          const isSelected = Boolean(selectedItems[folder.id]);
                          const isDragOver = dragOverFolderId === folder.id;
                          const isMenuOpen = activeMenuId === folder.id;
                          const count = getFolderItemCount(folder.id, folder);

                          return (
                            <FolderCard
                              key={folder.id}
                              folder={folder}
                              isSelected={isSelected}
                              isDragOver={isDragOver}
                              isMenuOpen={isMenuOpen}
                              isActive={activeItemId === folder.id}
                              isSelectionMode={isSelectionMode}
                              itemsCount={count}
                              folderStats={folderStatsMap[folder.id] || folder}
                              onSelect={(f, e) => toggleSelectItem(f, 'folder', e)}
                              onClick={(f, e) => {
                                if (isSelectionMode || selectedCount > 0 || e.ctrlKey || e.metaKey || e.shiftKey) {
                                  toggleSelectItem(f, 'folder', e);
                                  setIsSelectionMode(true);
                                } else {
                                  setActiveItemId(f.id);
                                }
                              }}
                              onDoubleClick={(f) => navigateToFolder(f.id, f.name)}
                              onDragStart={(e, f) => handleDragStart(e, f, 'folder')}
                              onDragOver={(e, fId) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setDragOverFolderId(fId);
                              }}
                              onDragLeave={() => {
                                if (dragOverFolderId === folder.id) setDragOverFolderId(null);
                              }}
                              onDrop={handleDropOnFolder}
                              onToggleMenu={(fId) => setActiveMenuId(isMenuOpen ? null : fId)}
                              onOpen={(f) => {
                                setActiveMenuId(null);
                                navigateToFolder(f.id, f.name);
                              }}
                              onRename={(f) => {
                                setActiveMenuId(null);
                                setEditingItem({ type: 'folder', id: f.id, name: f.name });
                              }}
                              onMove={(f) => {
                                setActiveMenuId(null);
                                openMoveModal({ id: f.id, type: 'folder', name: f.name });
                              }}
                              onDelete={(f, e) => requestDeleteFolder(f, e)}
                            />
                          );
                        })}

                        {/* File Cards */}
                        {group.files.map((file) => {
                          const isSelected = Boolean(selectedItems[file.id]);
                          const isMenuOpen = activeMenuId === file.id;

                          return (
                            <FileCard
                              key={file.id}
                              file={file}
                              isSelected={isSelected}
                              isMenuOpen={isMenuOpen}
                              isActive={activeItemId === file.id}
                              isSelectionMode={isSelectionMode}
                              onSelect={(f, e) => toggleSelectItem(f, 'file', e)}
                              onClick={(f, e) => {
                                if (isSelectionMode || selectedCount > 0 || e.ctrlKey || e.metaKey || e.shiftKey) {
                                  toggleSelectItem(f, 'file', e);
                                  setIsSelectionMode(true);
                                } else {
                                  setActiveItemId(f.id);
                                }
                              }}
                              onDoubleClick={(f, e) => handleOpenPreview(f, e)}
                              onDragStart={(e, f) => handleDragStart(e, f, 'file')}
                              onToggleMenu={(fId) => setActiveMenuId(isMenuOpen ? null : fId)}
                              onPreview={(f, e) => handleOpenPreview(f, e)}
                              onDownload={(f, e) => handleDownload(f, e)}
                              onCopy={(f, e) => handleCopyFile(f, e)}
                              onRename={(f) => {
                                setActiveMenuId(null);
                                const { base, ext } = splitFileName(f.name);
                                setEditingItem({ type: 'file', id: f.id, name: base, extension: ext, originalFullName: f.name });
                              }}
                              onMove={(f) => {
                                setActiveMenuId(null);
                                openMoveModal({ id: f.id, type: 'file', name: f.name });
                              }}
                              onDelete={(f, e) => requestDeleteFile(f, e)}
                            />
                          );
                        })}
                      </div>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    )}
  </div>

      {/* Floating Bulk Selection Action Bar */}
      <SelectionActionBar
        selectedCount={selectedCount}
        isBulkDownloading={isBulkDownloading}
        onMove={() => openMoveModal(Object.values(selectedItems))}
        onBulkDownload={handleBulkDownload}
        onBulkDelete={requestBulkDelete}
        onClearSelection={() => {
          setSelectedItems({});
          setIsSelectionMode(false);
        }}
      />

      {/* Move To Modal */}
      <MoveModal
        isOpen={moveModalConfig.isOpen}
        onClose={() => setMoveModalConfig({ isOpen: false, items: [] })}
        items={moveModalConfig.items}
        targetFolderId={moveModalTargetFolderId}
        breadcrumbs={moveModalBreadcrumbs}
        folders={moveModalFolders}
        isLoadingFolders={isLoadingMoveFolders}
        isMoving={isMovingItems}
        campusDisplayName={campusDisplayName}
        onSelectFolder={handleMoveModalSelectFolder}
        onNavigateUp={handleMoveModalNavigateUp}
        onResetToRoot={handleMoveModalResetToRoot}
        onConfirmMove={handleConfirmMoveTo}
      />

      {/* Delete Confirmation Modal with 3s Safety Cooldown */}
      <DeleteConfirmModal
        isOpen={deleteModalConfig.isOpen}
        onClose={() =>
          setDeleteModalConfig({ isOpen: false, type: null, targetId: null, targetName: '', items: [] })
        }
        type={deleteModalConfig.type}
        targetName={deleteModalConfig.targetName}
        items={deleteModalConfig.items}
        cooldown={deleteCooldown}
        isDeleting={isDeleting}
        onConfirmDelete={handleConfirmDelete}
      />

      {/* Rename Modal */}
      <RenameModal
        isOpen={Boolean(editingItem)}
        item={editingItem}
        onClose={() => {
          setEditingItem(null);
          setRenameError(null);
        }}
        onNameChange={(name) => {
          setEditingItem((prev) => ({ ...prev, name }));
          if (renameError) setRenameError(null);
        }}
        onSubmit={handleRenameItem}
        error={renameError}
      />

      {/* Create New Folder Modal */}
      <CreateFolderModal
        isOpen={isFolderModalOpen}
        onClose={() => {
          setIsFolderModalOpen(false);
          setNewFolderName('');
          setFolderCreationError(null);
        }}
        folderName={newFolderName}
        onFolderNameChange={(val) => {
          setNewFolderName(val);
          if (folderCreationError) setFolderCreationError(null);
        }}
        currentFolderId={currentFolderId}
        currentFolderName={currentFolderName}
        campusDisplayName={campusDisplayName}
        onSubmit={handleCreateFolder}
        error={folderCreationError}
        isSubmitting={isSubmittingFolder}
      />

      {/* Full-Screen Natural Gesture Document Preview */}
      <DocumentPreviewOverlay
        file={previewingFile}
        onClose={closePreview}
        onDownload={handleDownload}
        csvPreviewData={csvPreviewData}
        isCsvPreviewLoading={isCsvPreviewLoading}
        previewError={previewError}
        onPreviewError={setPreviewError}
      />

      {/* Real Animated Operation Feedback Modal with Tab-Close Protection */}
      <OperationFeedbackModal
        isOpen={operationModalConfig.isOpen}
        type={operationModalConfig.type}
        status={operationModalConfig.status}
        title={operationModalConfig.title}
        subtitle={operationModalConfig.subtitle}
        currentFileName={operationModalConfig.currentFileName}
        targetFolderName={operationModalConfig.targetFolderName}
        currentStep={operationModalConfig.currentStep}
        totalSteps={operationModalConfig.totalSteps}
        percent={operationModalConfig.percent}
        errorMessage={operationModalConfig.errorMessage}
        onClose={() => setOperationModalConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}

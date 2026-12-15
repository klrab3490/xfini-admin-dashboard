'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Ban,
  BookOpen,
  CreditCard,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  getUserById,
  getUserLoginLogs,
  type UserDetails,
  type LoginLog,
} from '@/services/userService';
import { getCourses, type Course } from '@/services/courseService';
import { updateUserAssignedCourses } from '@/services/authService';
import { resetUserDevice, toggleDeviceRestriction } from '@/services/deviceRestrictionService';
import {
  cancelSubscription,
  createSubscription,
  getEffectiveEndDate,
  getSubscriptionPlans,
  getUserSubscriptions,
  isSubscriptionCurrentlyActive,
} from '@/services/subscriptionService';
import type { Subscription, SubscriptionPlan } from '@/types/subscription';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

export default function UserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const [user, setUser] = useState<UserDetails | null>(null);
  const [creator, setCreator] = useState<UserDetails | null>(null);
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [courseSearch, setCourseSearch] = useState('');
  const [selectedToAdd, setSelectedToAdd] = useState<string[]>([]);
  const [updatingCourseId, setUpdatingCourseId] = useState<string | null>(null);
  const [addingCourses, setAddingCourses] = useState(false);
  const [addSubDialogOpen, setAddSubDialogOpen] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [examDateInput, setExamDateInput] = useState('');
  const [addingSub, setAddingSub] = useState(false);
  const [cancellingSubId, setCancellingSubId] = useState<string | null>(null);
  const [togglingDeviceRestriction, setTogglingDeviceRestriction] = useState(false);
  const [resettingDevice, setResettingDevice] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [u, l, allCourses, userSubs, allPlans] = await Promise.all([
          getUserById(userId),
          getUserLoginLogs(userId).catch(() => []),
          getCourses().catch(() => []),
          getUserSubscriptions(userId).catch(() => []),
          getSubscriptionPlans().catch(() => []),
        ]);
        setUser(u);
        setLogs(l);
        setCourses(allCourses);
        setSubscriptions(userSubs);
        setPlans(allPlans);
        if (u?.createdBy && !u.createdByName && !u.createdByEmail) {
          getUserById(u.createdBy)
            .then((c) => setCreator(c))
            .catch(() => setCreator(null));
        } else {
          setCreator(null);
        }
      } catch (err) {
        console.error(err);
        toast.error('Failed to load user details');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [userId]);

  const assignedCourseIds = useMemo(() => user?.assignedCourseIds || [], [user]);

  const connectedCourses = useMemo(() => {
    const courseMap = new Map(courses.map((c) => [c.id, c]));
    return assignedCourseIds.map((id) => ({
      id,
      course: courseMap.get(id) || null,
    }));
  }, [assignedCourseIds, courses]);

  const availableCourses = useMemo(() => {
    const assignedSet = new Set(assignedCourseIds);
    const q = courseSearch.trim().toLowerCase();
    return courses.filter((c) => {
      if (assignedSet.has(c.id)) return false;
      if (!q) return true;
      return c.title.toLowerCase().includes(q) || (c.category || '').toLowerCase().includes(q);
    });
  }, [assignedCourseIds, courses, courseSearch]);

  const handleRemoveCourse = async (courseId: string) => {
    if (!user) return;
    const updatedIds = assignedCourseIds.filter((id) => id !== courseId);
    try {
      setUpdatingCourseId(courseId);
      await updateUserAssignedCourses(userId, updatedIds);
      setUser((prev) => (prev ? { ...prev, assignedCourseIds: updatedIds } : prev));
      toast.success('Course removed from user');
    } catch (err) {
      console.error(err);
      toast.error('Failed to remove course');
    } finally {
      setUpdatingCourseId(null);
    }
  };

  const toggleSelectCourse = (courseId: string) => {
    setSelectedToAdd((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleAddCourses = async () => {
    if (!user || selectedToAdd.length === 0) return;
    const updatedIds = Array.from(new Set([...assignedCourseIds, ...selectedToAdd]));
    try {
      setAddingCourses(true);
      await updateUserAssignedCourses(userId, updatedIds);
      setUser((prev) => (prev ? { ...prev, assignedCourseIds: updatedIds } : prev));
      toast.success(
        selectedToAdd.length === 1
          ? 'Course added to user'
          : `${selectedToAdd.length} courses added to user`
      );
      setAddDialogOpen(false);
      setSelectedToAdd([]);
      setCourseSearch('');
    } catch (err) {
      console.error(err);
      toast.error('Failed to add courses');
    } finally {
      setAddingCourses(false);
    }
  };

  const activePlans = useMemo(() => {
    const active = plans.filter((p) => p.isActive);
    return active.length > 0 ? active : plans;
  }, [plans]);

  const selectedPlan = useMemo(
    () => activePlans.find((p) => p.id === selectedPlanId) || null,
    [activePlans, selectedPlanId]
  );

  const handleAddSubscription = async () => {
    if (!user || !selectedPlan) return;
    const isDurationInDays = Boolean(
      selectedPlan.durationInDays && selectedPlan.durationInDays > 0
    );
    const duration = isDurationInDays
      ? (selectedPlan.durationInDays as number)
      : selectedPlan.durationMonths || 1;
    try {
      setAddingSub(true);
      await createSubscription(
        userId,
        selectedPlan.id,
        selectedPlan.name,
        duration,
        selectedPlan.price,
        isDurationInDays,
        examDateInput ? new Date(examDateInput) : null
      );
      const updatedSubs = await getUserSubscriptions(userId);
      setSubscriptions(updatedSubs);
      toast.success('Subscription added');
      setAddSubDialogOpen(false);
      setSelectedPlanId('');
      setExamDateInput('');
    } catch (err) {
      console.error(err);
      toast.error('Failed to add subscription');
    } finally {
      setAddingSub(false);
    }
  };

  const handleCancelSubscription = async (subId: string) => {
    try {
      setCancellingSubId(subId);
      await cancelSubscription(subId);
      const [updatedSubs, updatedUser] = await Promise.all([
        getUserSubscriptions(userId),
        getUserById(userId),
      ]);
      setSubscriptions(updatedSubs);
      if (updatedUser) setUser(updatedUser);
      toast.success('Subscription cancelled');
    } catch (err) {
      console.error(err);
      toast.error('Failed to cancel subscription');
    } finally {
      setCancellingSubId(null);
    }
  };

  const formatSubDate = (value: Date | { toDate?: () => Date } | null | undefined) => {
    if (!value) return '—';
    const d = value instanceof Date ? value : value.toDate?.() || new Date();
    return d.toLocaleDateString();
  };

  const handleToggleDeviceRestriction = async (enabled: boolean) => {
    if (!user) return;
    try {
      setTogglingDeviceRestriction(true);
      await toggleDeviceRestriction(userId, enabled);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              deviceRestriction: enabled
                ? { ...(prev.deviceRestriction || {}), enabled: true }
                : { enabled: false },
            }
          : prev
      );
      toast.success(`Device restriction ${enabled ? 'enabled' : 'disabled'}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update device restriction');
    } finally {
      setTogglingDeviceRestriction(false);
    }
  };

  const handleResetDevice = async () => {
    if (!user) return;
    try {
      setResettingDevice(true);
      await resetUserDevice(userId);
      setUser((prev) =>
        prev
          ? {
              ...prev,
              deviceRestriction: {
                enabled: prev.deviceRestriction?.enabled ?? false,
              },
            }
          : prev
      );
      toast.success('Registered device reset');
    } catch (err) {
      console.error(err);
      toast.error('Failed to reset registered device');
    } finally {
      setResettingDevice(false);
    }
  };

  return (
    <ProtectedRoute requiredRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              nativeButton={false}
              render={<Link href="/users" />}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            {user?.photoUrl && (
              <Avatar className="h-12 w-12">
                <AvatarImage src={user.photoUrl} alt={user.displayName || user.email || 'User'} />
                <AvatarFallback>
                  {(user.displayName || user.email || 'U').slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            )}
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                {loading ? 'Loading...' : user?.displayName || 'User Details'}
              </h1>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            nativeButton={false}
            render={<Link href={`/users/${userId}/edit`} />}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Edit User
          </Button>
        </div>

        {loading ? (
          <Skeleton className="h-48 w-full" />
        ) : !user ? (
          <Card>
            <CardContent className="py-8 text-center text-muted-foreground">
              User not found.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">UID</span>
                  <span className="font-mono text-xs">{user.uid}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Role</span>
                  <Badge>{user.role}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Assigned Courses</span>
                  <span>{user.assignedCourseIds?.length || 0}</span>
                </div>
                {(user.createdBy || user.createdByName || user.createdByEmail) && (
                  <div className="flex justify-between gap-4">
                    <span className="text-muted-foreground">Created By</span>
                    {user.createdBy ? (
                      <Link
                        href={`/users/${user.createdBy}`}
                        className="truncate text-right font-medium hover:underline"
                      >
                        {user.createdByName ||
                          user.createdByEmail ||
                          creator?.displayName ||
                          creator?.email ||
                          user.createdBy}
                      </Link>
                    ) : (
                      <span className="truncate text-right">
                        {user.createdByName || user.createdByEmail}
                      </span>
                    )}
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Device Restriction</span>
                  <Button
                    size="xs"
                    onClick={() => handleToggleDeviceRestriction(!user.deviceRestriction?.enabled)}
                    disabled={togglingDeviceRestriction || resettingDevice}
                    className={
                      user.deviceRestriction?.enabled
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-red-600 text-white hover:bg-red-700'
                    }
                  >
                    {togglingDeviceRestriction && (
                      <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                    )}
                    {user.deviceRestriction?.enabled ? 'Active' : 'Disabled'}
                  </Button>
                </div>
                {user.deviceRestriction?.enabled && user.deviceRestriction?.registeredDeviceId && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-muted-foreground">Registered Device</span>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={handleResetDevice}
                      disabled={resettingDevice || togglingDeviceRestriction}
                    >
                      {resettingDevice ? (
                        <Loader2 className="mr-1.5 h-3 w-3 animate-spin" />
                      ) : (
                        <RotateCcw className="mr-1.5 h-3 w-3" />
                      )}
                      Reset Device
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Login Logs ({logs.length})</CardTitle>
              </CardHeader>
              <CardContent>
                {logs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No login history.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {logs.slice(0, 6).map((log, i) => (
                      <div key={log.id || i} className="rounded border p-2">
                        <p className="font-medium">{log.ipAddress || 'Unknown IP'}</p>
                        <p className="truncate text-muted-foreground">{log.deviceInfo}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">Subscriptions ({subscriptions.length})</CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setAddSubDialogOpen(true)}
                  disabled={addingSub || activePlans.length === 0}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Subscription
                </Button>
              </CardHeader>
              <CardContent>
                {subscriptions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-8 text-center">
                    <CreditCard className="mb-2 h-8 w-8 text-muted-foreground/60" />
                    <p className="text-sm text-muted-foreground">
                      No subscriptions found for this user.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y rounded-lg border">
                    {subscriptions.map((sub) => {
                      const isActive =
                        sub.status === 'active' && isSubscriptionCurrentlyActive(sub);
                      const statusLabel =
                        sub.status === 'cancelled' ? 'Cancelled' : isActive ? 'Active' : 'Expired';
                      const statusVariant =
                        sub.status === 'cancelled'
                          ? 'destructive'
                          : isActive
                            ? 'default'
                            : 'secondary';
                      const isCancelling = cancellingSubId === sub.id;

                      return (
                        <div
                          key={sub.id}
                          className="flex flex-col justify-between gap-3 px-4 py-3 text-sm sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                href={`/subscriptions/detail/${sub.id}`}
                                className="font-medium hover:underline"
                              >
                                {sub.planName}
                              </Link>
                              <Badge variant={statusVariant} className="text-xs">
                                {statusLabel}
                              </Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span>
                                {formatSubDate(sub.startDate)} →{' '}
                                {getEffectiveEndDate(sub).toLocaleDateString()}
                              </span>
                              {sub.examDate && <span>Exam: {formatSubDate(sub.examDate)}</span>}
                              <span>Price: {sub.price}</span>
                            </div>
                          </div>
                          {isActive && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="self-start text-destructive hover:bg-destructive/10 hover:text-destructive sm:self-auto"
                              onClick={() => handleCancelSubscription(sub.id)}
                              disabled={isCancelling || addingSub}
                            >
                              {isCancelling ? (
                                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                              ) : (
                                <Ban className="mr-1.5 h-4 w-4" />
                              )}
                              Cancel
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">
                  Connected Courses ({connectedCourses.length})
                </CardTitle>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setAddDialogOpen(true)}
                  disabled={addingCourses}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Course
                </Button>
              </CardHeader>
              <CardContent>
                {connectedCourses.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-8 text-center">
                    <BookOpen className="mb-2 h-8 w-8 text-muted-foreground/60" />
                    <p className="text-sm text-muted-foreground">
                      No courses connected to this user.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y rounded-lg border">
                    {connectedCourses.map(({ id, course }) => {
                      const isRemoving = updatingCourseId === id;
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                        >
                          <div className="min-w-0 flex-1">
                            {course ? (
                              <Link
                                href={`/courses/${course.id}`}
                                className="font-medium hover:underline"
                              >
                                {course.title}
                              </Link>
                            ) : (
                              <span className="font-medium text-muted-foreground">
                                Unknown Course ({id})
                              </span>
                            )}
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              {course?.category && (
                                <Badge variant="secondary" className="text-xs">
                                  {course.category}
                                </Badge>
                              )}
                              {course && (
                                <Badge
                                  variant={course.isPublished ? 'default' : 'outline'}
                                  className="text-xs"
                                >
                                  {course.isPublished ? 'Published' : 'Draft'}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => handleRemoveCourse(id)}
                            disabled={isRemoving || addingCourses}
                          >
                            {isRemoving ? (
                              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="mr-1.5 h-4 w-4" />
                            )}
                            Remove
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        <Dialog
          open={addDialogOpen}
          onOpenChange={(open) => {
            setAddDialogOpen(open);
            if (!open) {
              setSelectedToAdd([]);
              setCourseSearch('');
            }
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Courses</DialogTitle>
              <DialogDescription>
                Select courses to connect to {user?.displayName || 'this user'}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search available courses..."
                  className="pl-9"
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                />
              </div>
              <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border p-3">
                {availableCourses.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    {courses.length === assignedCourseIds.length
                      ? 'All courses are already connected.'
                      : 'No matching courses found.'}
                  </p>
                ) : (
                  availableCourses.map((course) => (
                    <label
                      key={course.id}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-md p-1.5 text-sm hover:bg-muted/50"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Checkbox
                          checked={selectedToAdd.includes(course.id)}
                          onCheckedChange={() => toggleSelectCourse(course.id)}
                        />
                        <span className="truncate font-medium">{course.title}</span>
                      </div>
                      {course.category && (
                        <Badge variant="secondary" className="shrink-0 text-xs">
                          {course.category}
                        </Badge>
                      )}
                    </label>
                  ))
                )}
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setAddDialogOpen(false)}
                disabled={addingCourses}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddCourses}
                disabled={selectedToAdd.length === 0 || addingCourses}
              >
                {addingCourses && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Selected{selectedToAdd.length > 0 ? ` (${selectedToAdd.length})` : ''}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={addSubDialogOpen}
          onOpenChange={(open) => {
            setAddSubDialogOpen(open);
            if (!open) {
              setSelectedPlanId('');
              setExamDateInput('');
            }
          }}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Subscription</DialogTitle>
              <DialogDescription>
                Assign a subscription plan to {user?.displayName || 'this user'}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Subscription Plan</Label>
                <Select value={selectedPlanId} onValueChange={(v) => setSelectedPlanId(v ?? '')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a plan" />
                  </SelectTrigger>
                  <SelectContent>
                    {activePlans.map((plan) => (
                      <SelectItem key={plan.id} value={plan.id}>
                        {plan.name} (
                        {plan.durationInDays && plan.durationInDays > 0
                          ? `${plan.durationInDays}d`
                          : `${plan.durationMonths || 1}m`}
                        {' · '}
                        {plan.price})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="exam-date">Exam Date (optional)</Label>
                <Input
                  id="exam-date"
                  type="date"
                  value={examDateInput}
                  onChange={(e) => setExamDateInput(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setAddSubDialogOpen(false)}
                disabled={addingSub}
              >
                Cancel
              </Button>
              <Button onClick={handleAddSubscription} disabled={!selectedPlan || addingSub}>
                {addingSub && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Add Subscription
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ProtectedRoute>
  );
}

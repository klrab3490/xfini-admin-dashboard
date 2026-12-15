'use client';

import React, { useState } from 'react';
import {
  Mail,
  Phone,
  Calendar,
  GraduationCap,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Edit,
  MessageSquare,
} from 'lucide-react';
import type { StudentWithCourses } from '@/types/student';
import {
  formatDate,
  getDaysUntilExam,
  getProfilePhoto,
  getProfileStatus,
} from '@/services/studentService';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ImageLightbox } from './ImageLightbox';

interface StudentDetailsModalProps {
  student: StudentWithCourses | null;
  open: boolean;
  onClose: () => void;
  onEdit: () => void;
  onAssignCourses?: () => void;
  onSendMessage?: () => void;
}

export const StudentDetailsModal: React.FC<StudentDetailsModalProps> = ({
  student,
  open,
  onClose,
  onEdit,
  onAssignCourses,
  onSendMessage,
}) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!student) return null;

  const profileStatus = getProfileStatus(student);
  const daysUntilExam = getDaysUntilExam(student.examDate);
  const profilePhotoUrl = getProfilePhoto(student.photoUrl);

  const statusConfig = {
    complete: {
      label: 'Profile Complete',
      icon: CheckCircle2,
      className: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
    },
    incomplete: {
      label: 'Profile Incomplete',
      icon: AlertTriangle,
      className: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400',
    },
    'not-started': {
      label: 'Profile Not Started',
      icon: XCircle,
      className: 'border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400',
    },
  }[profileStatus];

  const StatusIcon = statusConfig.icon;

  return (
    <>
      <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Student Details</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col items-center space-y-2 py-2 text-center">
            <Avatar
              className={`h-24 w-24 ${student.photoUrl ? 'cursor-pointer ring-offset-2 hover:ring-2 hover:ring-primary' : ''}`}
              onClick={() => student.photoUrl && setLightboxOpen(true)}
            >
              <AvatarImage src={profilePhotoUrl} alt={student.displayName} />
              <AvatarFallback className="text-xl">
                {(student.displayName || student.email || 'S').slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <h3 className="text-lg font-semibold">{student.displayName}</h3>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="outline" className={statusConfig.className}>
                <StatusIcon className="mr-1 h-3.5 w-3.5" />
                {statusConfig.label}
              </Badge>
              {student.subscriptionPeriod && (
                <Badge variant="secondary">{student.subscriptionPeriod}</Badge>
              )}
            </div>
          </div>

          <Separator />

          <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Email</span>
              <p className="flex items-center gap-1.5 font-medium">
                <Mail className="h-4 w-4 text-muted-foreground" />
                {student.email}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Mobile</span>
              <p className="flex items-center gap-1.5 font-medium">
                <Phone className="h-4 w-4 text-muted-foreground" />
                {student.mobile || 'Not provided'}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Exam Date</span>
              <p className="flex items-center gap-1.5 font-medium">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                {student.examDate ? formatDate(student.examDate) : 'Not set'}
                {daysUntilExam !== null && daysUntilExam >= 0 && ` (${daysUntilExam} days left)`}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-muted-foreground">Joined / Last Active</span>
              <p className="font-medium">
                {formatDate(student.createdAt)} · Last: {formatDate(student.lastLogin)}
              </p>
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <h4 className="flex items-center gap-1.5 text-sm font-semibold">
              <GraduationCap className="h-4 w-4" />
              Assigned Courses ({student.courses?.length ?? student.assignedCourseIds.length})
            </h4>
            {student.courses && student.courses.length > 0 ? (
              <div className="space-y-2">
                {student.courses.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                  >
                    <span className="font-medium">{c.title}</span>
                    {c.category && (
                      <span className="max-w-xs truncate text-xs text-muted-foreground">
                        {c.category}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No courses assigned yet.</p>
            )}
          </div>

          <DialogFooter className="flex-wrap gap-2">
            {onSendMessage && (
              <Button variant="outline" onClick={onSendMessage}>
                <MessageSquare className="mr-1.5 h-4 w-4" />
                Message
              </Button>
            )}
            {onAssignCourses && (
              <Button variant="outline" onClick={onAssignCourses}>
                <GraduationCap className="mr-1.5 h-4 w-4" />
                Assign Courses
              </Button>
            )}
            <Button onClick={onEdit}>
              <Edit className="mr-1.5 h-4 w-4" />
              Edit Student
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {student.photoUrl && (
        <ImageLightbox
          open={lightboxOpen}
          imageUrl={profilePhotoUrl}
          alt={student.displayName}
          onClose={() => setLightboxOpen(false)}
        />
      )}
    </>
  );
};

export default StudentDetailsModal;

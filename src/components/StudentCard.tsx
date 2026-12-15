'use client';

import React, { useState } from 'react';
import {
  MoreVertical,
  GraduationCap,
  Phone,
  Mail,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import type { StudentAccount } from '@/types/student';
import {
  formatDate,
  formatDateRelative,
  getDaysUntilExam,
  getProfilePhoto,
  getProfileStatus,
} from '@/services/studentService';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ImageLightbox } from './ImageLightbox';

interface StudentCardProps {
  student: StudentAccount;
  onViewDetails: () => void;
  onEdit: () => void;
  onAssignCourses?: () => void;
  onSendMessage?: () => void;
}

export const StudentCard: React.FC<StudentCardProps> = ({
  student,
  onViewDetails,
  onEdit,
  onAssignCourses,
  onSendMessage,
}) => {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const profileStatus = getProfileStatus(student);
  const daysUntilExam = getDaysUntilExam(student.examDate);
  const profilePhotoUrl = getProfilePhoto(student.photoUrl);

  const statusConfig = {
    complete: {
      label: 'Complete',
      icon: CheckCircle2,
      className: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
    },
    incomplete: {
      label: 'Incomplete',
      icon: AlertTriangle,
      className: 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400',
    },
    'not-started': {
      label: 'Not Started',
      icon: XCircle,
      className: 'border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400',
    },
  }[profileStatus];

  const StatusIcon = statusConfig.icon;

  return (
    <>
      <Card className="cursor-pointer transition-shadow hover:shadow-md" onClick={onViewDetails}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <Avatar
                className={`h-12 w-12 shrink-0 ${student.photoUrl ? 'cursor-pointer ring-offset-2 hover:ring-2 hover:ring-primary' : ''}`}
                onClick={(e) => {
                  if (student.photoUrl) {
                    e.stopPropagation();
                    setLightboxOpen(true);
                  }
                }}
              >
                <AvatarImage src={profilePhotoUrl} alt={student.displayName} />
                <AvatarFallback>
                  {(student.displayName || student.email || 'S').slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate font-semibold leading-none">{student.displayName}</h3>
                  <Badge variant="outline" className={statusConfig.className}>
                    <StatusIcon className="mr-1 h-3 w-3" />
                    {statusConfig.label}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1 truncate">
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    {student.email}
                  </span>
                  {student.mobile && (
                    <span className="flex items-center gap-1">
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      {student.mobile}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
                <DropdownMenuItem onClick={onViewDetails}>View Details</DropdownMenuItem>
                <DropdownMenuItem onClick={onEdit}>Edit Account</DropdownMenuItem>
                {onAssignCourses && (
                  <DropdownMenuItem onClick={onAssignCourses}>Assign Courses</DropdownMenuItem>
                )}
                {onSendMessage && (
                  <DropdownMenuItem onClick={onSendMessage}>Send Message</DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              {student.subscriptionPeriod && (
                <Badge variant="secondary">{student.subscriptionPeriod}</Badge>
              )}
              <Badge variant="outline" className="gap-1">
                <GraduationCap className="h-3 w-3" />
                {student.assignedCourseIds.length}{' '}
                {student.assignedCourseIds.length === 1 ? 'Course' : 'Courses'}
              </Badge>
              {student.examDate && (
                <Badge variant="outline" className="gap-1">
                  <Calendar className="h-3 w-3" />
                  Exam: {formatDate(student.examDate)}
                  {daysUntilExam !== null && daysUntilExam >= 0 && ` (${daysUntilExam}d)`}
                </Badge>
              )}
            </div>
            <span className="text-muted-foreground">
              Last active: {formatDateRelative(student.lastLogin)}
            </span>
          </div>
        </CardContent>
      </Card>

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

export default StudentCard;

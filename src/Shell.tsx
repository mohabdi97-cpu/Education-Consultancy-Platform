import { useEffect, useState, type ReactNode } from 'react';
import {
  AppShell, Avatar, Badge, Button, Icon, IconButton, LayerProvider,
  SegmentedControl, SegmentedControlItem, SideNav, SideNavItem,
  SideNavSection, Text, TopNav,
} from '@astryxdesign/core';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import astryxArabic from '@astryxdesign/core/locales/ar-SA.generated.js';
import { Theme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';
import {
  Bell, BookOpen, FileText, Globe2, GraduationCap, LayoutDashboard, Settings2,
  UsersRound,
} from 'lucide-react';
import type { Locale, Page, Role } from './types';

export interface ShellProps {
  locale: Locale;
  role: Role;
  page: Page;
  onLocale: (value: Locale) => void;
  onRole: (value: Role) => void;
  onPage: (value: Page) => void;
  unread: number;
  children: ReactNode;
}

const workspacePages: Page[] = ['overview', 'applications', 'students', 'catalogue'];
const studentPages: Page[] = ['overview', 'applications', 'catalogue'];
const accountPages: Page[] = ['notifications', 'settings'];
const icons = {
  overview: LayoutDashboard,
  applications: FileText,
  students: UsersRound,
  catalogue: BookOpen,
  notifications: Bell,
  settings: Settings2,
};
const copy = {
  en: {
    overview: 'Overview', applications: 'Applications', students: 'Students',
    catalogue: 'Course catalogue', notifications: 'Notifications', settings: 'Settings',
    portfolio: 'My applications', workspace: 'Workspace', account: 'Account',
    brand: 'Bridgeway', tagline: 'Education consultancy', demo: 'Demo workspace',
    fiction: 'Sample records only', staff: 'Staff', student: 'Student',
    navigation: 'Workspace navigation', toolbar: 'Workspace controls',
    roleLabel: 'Demo role', localeLabel: 'Switch to Arabic',
    staffName: 'Admissions team', studentName: 'Student account',
  },
  ar: {
    overview: 'نظرة عامة', applications: 'الطلبات', students: 'الطلاب',
    catalogue: 'دليل البرامج', notifications: 'الإشعارات', settings: 'الإعدادات',
    portfolio: 'طلباتي', workspace: 'مساحة العمل', account: 'الحساب',
    brand: 'بريدجواي', tagline: 'للاستشارات التعليمية', demo: 'مساحة تجريبية',
    fiction: 'بيانات تجريبية فقط', staff: 'الموظفون', student: 'الطالب',
    navigation: 'التنقل في مساحة العمل', toolbar: 'أدوات مساحة العمل',
    roleLabel: 'الدور التجريبي', localeLabel: 'التبديل إلى الإنجليزية',
    staffName: 'فريق القبول', studentName: 'حساب الطالب',
  },
};

export function Shell({ locale, role, page, onLocale, onRole, onPage, unread, children }: ShellProps) {
  const t = copy[locale];
  const direction = locale === 'ar' ? 'rtl' : 'ltr';
  const [mobileOpen, setMobileOpen] = useState(false);
  const formatCount = new Intl.NumberFormat(locale === 'ar' ? 'ar-SA' : 'en-GB');

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = direction;
  }, [locale, direction]);

  function navigate(value: Page) {
    onPage(value);
    setMobileOpen(false);
  }

  function pageLabel(value: Page) {
    return role === 'student' && value === 'applications' ? t.portfolio : t[value];
  }

  function navItem(value: Page) {
    const counter = value === 'notifications' && unread > 0
      ? <Badge variant="purple" label={formatCount.format(unread)} />
      : undefined;
    return <SideNavItem
      key={value}
      label={pageLabel(value)}
      icon={<Icon icon={icons[value]} size="sm" />}
      endContent={counter}
      isSelected={page === value}
      onClick={() => navigate(value)}
    />;
  }

  const heading = (
    <div className="bridgeway-brand" aria-label={t.brand}>
      <span className="brand-mark"><Icon icon={GraduationCap} size="lg" /></span>
      <span className="brand-text">
        <Text className="brand-name">{t.brand}</Text>
        <span className="brand-caption">{t.tagline}</span>
      </span>
    </div>
  );

  const controls = (
    <div className="top-controls">
      <SegmentedControl
        className="role-switch"
        label={t.roleLabel}
        size="sm"
        value={role}
        onChange={(value) => {
          if (value === 'staff' || value === 'student') {
            onRole(value);
            setMobileOpen(false);
          }
        }}
      >
        <SegmentedControlItem value="staff" label={t.staff} />
        <SegmentedControlItem value="student" label={t.student} />
      </SegmentedControl>
      <Button
        className="language-switch"
        aria-label={t.localeLabel}
        label={locale === 'ar' ? 'EN' : 'العربية'}
        icon={<Icon icon={Globe2} size="sm" />}
        size="sm"
        variant="ghost"
        onClick={() => onLocale(locale === 'ar' ? 'en' : 'ar')}
      />
      <div className="header-bell">
        <IconButton
          label={t.notifications}
          icon={<Icon icon={Bell} size="sm" />}
          size="sm"
          variant="ghost"
          onClick={() => navigate('notifications')}
        />
        {unread > 0 && <span className="bell-dot" />}
      </div>
      <div className="header-account">
        <Avatar name={role === 'staff' ? t.staffName : t.studentName} size="sm" />
      </div>
    </div>
  );

  const navigation = (
    <SideNav
      aria-label={t.navigation}
      className="bridgeway-sidebar"
      footer={
        <div className="side-demo">
          <span className="side-demo-dot" aria-hidden="true" />
          <div><strong>{t.demo}</strong><span>{t.fiction}</span></div>
        </div>
      }
    >
      <SideNavSection title={t.workspace}>
        {(role === 'staff' ? workspacePages : studentPages).map(navItem)}
      </SideNavSection>
      <SideNavSection title={t.account}>{accountPages.map(navItem)}</SideNavSection>
    </SideNav>
  );

  return (
    <InternationalizationProvider
      locale={locale === 'ar' ? 'ar-SA' : 'en'}
      dir={direction}
      messages={{ 'ar-SA': astryxArabic }}
    >
      <Theme theme={neutralTheme} mode="light">
        <LayerProvider>
          <div className="bridgeway" dir={direction} lang={locale}>
            <AppShell
              className="bridgeway-shell"
              height="auto"
              contentPadding={0}
              mobileNav={{ isOpen: mobileOpen, onOpenChange: setMobileOpen }}
              topNav={
                <TopNav
                  label={t.toolbar}
                  className="bridgeway-topnav"
                  heading={heading}
                  startContent={
                    <div className="top-context">
                      <span>{t.workspace}</span>
                      <Icon icon="chevronRight" size="xsm" />
                      <strong>{pageLabel(page)}</strong>
                    </div>
                  }
                  endContent={controls}
                />
              }
              sideNav={navigation}
            >
              <div className="workspace workspace-content">{children}</div>
            </AppShell>
          </div>
        </LayerProvider>
      </Theme>
    </InternationalizationProvider>
  );
}
